/**
 * @file  f22_q1_lab3_slots.c
 * @brief Fall 2022 Q1: producers download STRAIGHT INTO a reserved slot of the shared buffer,
 *        instead of into a local RECV_BUF that is then copied into shared memory.
 * Starter-code patterns:
 *   lab3/cURL_IPC/main_2proc.c  flattened RECV_BUF (buf points just past the struct),
 *                               sizeof_shm_recv_buf + shm_recv_buf_init, CURLOPT_WRITEDATA
 *                               pointing INTO shared memory, child downloads / parent reaps
 *   lab3/sem/sem_simple.c       process-shared sem_t in a shm segment, init before fork
 *   lab3/fork/forkN.c           fork N children, child breaks out, parent waitpid()s each
 * Usage: ./f22_q1_lab3_slots URL...   (file:// URLs work for testing)
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <semaphore.h>
#include <sys/shm.h>
#include <sys/stat.h>
#include <sys/wait.h>
#include <curl/curl.h>

/* ANSWER START */
#define NUM_SLOTS 3             /* bounded buffer: 3 strips in memory at most */
#define SLOT_BYTES 10240        /* 10K per strip, as in lab3's BUF_SIZE */
#define NUM_PROD 2
#define NUM_CONS 2
#define SEM_PROC 1
enum { FREE, FILLING, READY, TAKEN };

typedef struct recv_buf_flat {  /* lab3's flattened RECV_BUF, one per slot */
    char *buf;                  /* points just past this struct, inside the segment */
    size_t size;
    size_t max_size;
    int seq;
} RECV_BUF;

typedef struct {
    sem_t spaces;               /* init NUM_SLOTS: FREE slots */
    sem_t items;                /* init 0: READY slots */
    sem_t mutex;                /* init 1: protects state[], next_strip, done */
    int state[NUM_SLOTS];
    int next_strip;             /* next strip a producer should fetch */
    int consumed;               /* strips consumed so far */
} CTRL;

/* slot i starts at base + i * slot_stride */
static size_t slot_stride(void) { return sizeof(RECV_BUF) + SLOT_BYTES; }

/* lab3's write callback: appends into the shared slot it was given */
size_t write_cb_curl(char *p_recv, size_t size, size_t nmemb, void *p_userdata)
{
    size_t realsize = size * nmemb;
    RECV_BUF *p = (RECV_BUF *)p_userdata;
    if (p->size + realsize + 1 > p->max_size) {
        fprintf(stderr, "User buffer is too small, abort...\n");
        abort();
    }
    memcpy(p->buf + p->size, p_recv, realsize);
    p->size += realsize;
    p->buf[p->size] = 0;
    return realsize;
}

void producer(CTRL *c, char *slots, char **urls, int n_urls)
{
    curl_global_init(CURL_GLOBAL_DEFAULT);
    while (1) {
        sem_wait(&c->mutex);
        int strip = c->next_strip++;            /* claim a strip to fetch */
        sem_post(&c->mutex);
        if (strip >= n_urls) {
            break;
        }

        sem_wait(&c->spaces);                   /* wait for a FREE slot */
        sem_wait(&c->mutex);
        int i = 0;
        while (c->state[i] != FREE) { i++; }    /* spaces > 0 guarantees one exists */
        c->state[i] = FILLING;                  /* reserved: nobody else touches slot i */
        sem_post(&c->mutex);

        RECV_BUF *slot = (RECV_BUF *)(slots + i * slot_stride());
        slot->size = 0;
        slot->seq = strip;                      /* lab3 reads this from X-Ece252-Fragment */

        CURL *curl_handle = curl_easy_init();
        curl_easy_setopt(curl_handle, CURLOPT_URL, urls[strip]);
        curl_easy_setopt(curl_handle, CURLOPT_WRITEFUNCTION, write_cb_curl);
        curl_easy_setopt(curl_handle, CURLOPT_WRITEDATA, (void *)slot); /* NO local copy */
        CURLcode res = curl_easy_perform(curl_handle);   /* download WITHOUT holding mutex */
        if (res != CURLE_OK) {
            fprintf(stderr, "curl_easy_perform() failed: %s\n", curl_easy_strerror(res));
        }
        curl_easy_cleanup(curl_handle);

        sem_wait(&c->mutex);
        c->state[i] = READY;
        sem_post(&c->mutex);
        sem_post(&c->items);                    /* only now can a consumer take it */
    }
    curl_global_cleanup();
}

void consumer(CTRL *c, char *slots, int n_urls)
{
    while (1) {
        sem_wait(&c->mutex);
        if (c->consumed >= n_urls) {            /* all strips handed out */
            sem_post(&c->mutex);
            sem_post(&c->items);                /* wake another consumer so it can quit */
            break;
        }
        sem_post(&c->mutex);

        sem_wait(&c->items);
        sem_wait(&c->mutex);
        if (c->consumed >= n_urls) {            /* woken only so we can quit */
            sem_post(&c->mutex);
            sem_post(&c->items);
            break;
        }
        int i = 0;
        while (c->state[i] != READY) { i++; }   /* slots finish out of order: search */
        c->state[i] = TAKEN;
        c->consumed++;
        sem_post(&c->mutex);

        RECV_BUF *slot = (RECV_BUF *)(slots + i * slot_stride());
        printf("consumer %d: strip %d, %zu bytes from slot %d\n",
               getpid(), slot->seq, slot->size, i);       /* process the strip here */

        sem_wait(&c->mutex);
        c->state[i] = FREE;
        sem_post(&c->mutex);
        sem_post(&c->spaces);
    }
}

int main(int argc, char **argv)
{
    int n_urls = argc - 1;
    pid_t cpids[NUM_PROD + NUM_CONS];
    pid_t pid = 0;
    size_t shm_size = sizeof(CTRL) + NUM_SLOTS * slot_stride();

    int shmid = shmget(IPC_PRIVATE, shm_size, IPC_CREAT | IPC_EXCL | S_IRUSR | S_IWUSR);
    if (shmid == -1) {
        perror("shmget");
        abort();
    }
    CTRL *c = shmat(shmid, NULL, 0);            /* attach BEFORE fork: same address in */
    if (c == (void *) -1) {                     /* every child, so slot->buf stays valid */
        perror("shmat");
        abort();
    }
    char *slots = (char *)c + sizeof(CTRL);

    memset(c, 0, sizeof(CTRL));
    if (sem_init(&c->spaces, SEM_PROC, NUM_SLOTS) != 0 ||
        sem_init(&c->items, SEM_PROC, 0) != 0 ||
        sem_init(&c->mutex, SEM_PROC, 1) != 0) {
        perror("sem_init");
        abort();
    }
    for (int i = 0; i < NUM_SLOTS; i++) {       /* lab3's shm_recv_buf_init, per slot */
        RECV_BUF *slot = (RECV_BUF *)(slots + i * slot_stride());
        slot->buf = (char *)slot + sizeof(RECV_BUF);
        slot->size = 0;
        slot->max_size = SLOT_BYTES;
        slot->seq = -1;
        c->state[i] = FREE;
    }

    for (int i = 0; i < NUM_PROD + NUM_CONS; i++) {
        pid = fork();
        if (pid > 0) {                          /* parent */
            cpids[i] = pid;
        } else if (pid == 0) {                  /* child */
            if (i < NUM_PROD) {
                producer(c, slots, argv + 1, n_urls);
            } else {
                consumer(c, slots, n_urls);
            }
            shmdt(c);
            exit(0);
        } else {
            perror("fork");
            abort();
        }
    }

    for (int i = 0; i < NUM_PROD + NUM_CONS; i++) {
        waitpid(cpids[i], NULL, 0);
    }
    sem_destroy(&c->spaces);
    sem_destroy(&c->items);
    sem_destroy(&c->mutex);
    shmdt(c);
    shmctl(shmid, IPC_RMID, NULL);
    return 0;
}
/* ANSWER END */
