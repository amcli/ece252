/**
 * @file  f22_q4_lumberjack.c
 * @brief Fall 2022 Q4.1-4.3: shared memory setup, producer/consumer THREADS, AIO log writes.
 * Starter-code patterns:
 *   lab3/sem/sem_simple.c  sem_t inside a shmget segment, sem_init(.., SEM_PROC, ..),
 *                          memset the shared data to empty it
 *   lab3/shm/shm_simple.c  shmget(IPC_PRIVATE, ...) then shmat(shmid, NULL, 0)
 * POSIX AIO with SIGEV_THREAD is NOT in the starter code (lecture L28 API).
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <fcntl.h>
#include <unistd.h>
#include <semaphore.h>
#include <pthread.h>
#include <aio.h>
#include <sys/shm.h>

#define MAX_LENGTH 64
volatile int quit = 0;

typedef struct {                /* given */
  char message[MAX_LENGTH];
  int message_length;
} log_msg;

static int g_log_fd = -1, g_events = 0;
log_msg get_next_event(void) {
    log_msg m;
    usleep(2000);               /* events arrive over time */
    m.message_length = snprintf(m.message, MAX_LENGTH, "event %d\n", g_events++);
    return m;
}
int get_output_file_descriptor(void) { return g_log_fd; }
void write_to_log_file(int log_file_descriptor, char *log_line, int log_line_length);

/* ANSWER START */
#define ARRAY_SIZE 100
#define SEM_PROC 1              /* it lives in a shm segment, so make it process-shared */

typedef struct {
    sem_t items;                /* 0: messages waiting */
    sem_t spaces;               /* ARRAY_SIZE: free slots */
    log_msg array[ARRAY_SIZE];  /* a real array, not a pointer: valid in any process */
} shared;

typedef struct {                /* given */
    int shmid;
    void* mem;
} shmem;

shmem* create_and_attach_shmem( ) {
    shmem* sm = malloc(sizeof(shmem));
    sm->shmid = shmget(IPC_PRIVATE, sizeof(shared), IPC_CREAT | 0666);
    sm->mem = shmat(sm->shmid, NULL, 0);
    return sm;
}

void initialize_shared( shared* s ) {
    sem_init(&s->items, SEM_PROC, 0);
    sem_init(&s->spaces, SEM_PROC, ARRAY_SIZE);
    memset(s->array, 0, sizeof(s->array));      /* "including an empty array" */
}

void* producer( void* arg ) {
    shared* s = (shared*) arg;
    int current = 0;
    while( !quit ) {
        log_msg message = get_next_event( );
        sem_wait(&s->spaces);
        s->array[current] = message;            /* struct copy: one producer, so no mutex */
        current = (current + 1) % ARRAY_SIZE;
        sem_post(&s->items);
    }
    pthread_exit(NULL);
}

void* consumer ( void* arg ) {
    shared* s = (shared*) arg;
    int output_file = get_output_file_descriptor();
    int current = 0;                            /* the consumer's own index */
    while( !quit ) {
        sem_wait(&s->items);
        log_msg* m = &s->array[current];
        char* line = malloc(m->message_length); /* copy OUT: the slot gets reused while */
        memcpy(line, m->message, m->message_length);    /* the AIO is still running */
        int length = m->message_length;
        current = (current + 1) % ARRAY_SIZE;
        sem_post(&s->spaces);
        write_to_log_file(output_file, line, length);
    }
    pthread_exit(NULL);
}

void cleanup( union sigval arg ) {
    struct aiocb* cb = (struct aiocb*) arg.sival_ptr;
    aio_return(cb);                             /* required, exactly once */
    free((void*) cb->aio_buf);                  /* the log line */
    free(cb);
}

void write_to_log_file( int log_file_descriptor, char* log_line, int log_line_length ) {
    struct aiocb* cb = malloc(sizeof(struct aiocb));    /* heap: outlives this call */
    memset(cb, 0, sizeof(struct aiocb));
    cb->aio_fildes = log_file_descriptor;
    cb->aio_buf = log_line;
    cb->aio_nbytes = log_line_length;
    cb->aio_offset = 0;                         /* ignored: the fd is open with O_APPEND */
    cb->aio_sigevent.sigev_notify = SIGEV_THREAD;
    cb->aio_sigevent.sigev_notify_function = cleanup;
    cb->aio_sigevent.sigev_notify_attributes = NULL;
    cb->aio_sigevent.sigev_value.sival_ptr = cb;
    aio_write(cb);
}
/* ANSWER END */

int main(void)
{
    g_log_fd = open("lumberjack.log", O_WRONLY | O_CREAT | O_TRUNC | O_APPEND, 0644);
    shmem* sm = create_and_attach_shmem();
    shared* s = sm->mem;
    initialize_shared(s);
    pthread_t p, c;
    pthread_create(&c, NULL, consumer, s);
    pthread_create(&p, NULL, producer, s);
    usleep(100000);             /* demo: run for 0.1 s, then shut down */
    quit = 1;
    pthread_join(p, NULL);
    sem_post(&s->items);        /* wake the consumer if it is blocked so it sees quit */
    pthread_join(c, NULL);
    usleep(100000);             /* let the last AIO writes and cleanup() threads finish */
    shmdt(sm->mem);
    shmctl(sm->shmid, IPC_RMID, NULL);
    free(sm);
    return 0;
}
