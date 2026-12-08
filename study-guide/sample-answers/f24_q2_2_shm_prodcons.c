/**
 * @file  f24_q2_2_shm_prodcons.c
 * @brief Fall 2024 Q2.2: parent produces, child consumes, buffer in shared memory.
 * Starter-code patterns:
 *   lab3/sem/sem_simple.c  sem_t inside a shmget segment, sem_init(.., SEM_PROC, ..), fork,
 *                          perror + abort on every failed call
 *   lab3/fork/forkN.c      pid > 0 parent / pid == 0 child / else perror("fork")
 */
#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>
#include <string.h>
#include <unistd.h>
#include <semaphore.h>
#include <sys/shm.h>
#include <sys/stat.h>
#include <sys/wait.h>

#define BUF_SIZE 5
#define SEM_PROC 1              /* non-zero pshared: sems are shared between processes */
typedef int item;

typedef struct {                /* given by the exam */
  sem_t items;
  sem_t spaces;
  item array[BUF_SIZE];
} shared_buf;

/* --- exam-provided functions, stubbed so this file runs ------------------- */
shared_buf *g_buf = NULL;
static int g_in = 0, g_out = 0, g_next = 0;
void produce_item( ) { g_buf->array[g_in] = g_next++; g_in = (g_in + 1) % BUF_SIZE; }
void consume_item( ) {
    printf("consumed %d\n", g_buf->array[g_out]); fflush(stdout);
    g_out = (g_out + 1) % BUF_SIZE;
    if ( g_buf->array[(g_out + BUF_SIZE - 1) % BUF_SIZE] == 19 ) { _exit(0); } /* stop the demo */
}
/* test harness only: remember where the segment is attached, so the stubs can find it */
static void *attach_for_stubs(int id) { return g_buf = shmat(id, NULL, 0); }
#define shmat(id, addr, flags) attach_for_stubs(id)

/* ANSWER START */
int main( int argc, char** argv ) {
    pid_t cpid = 0;

    /* create + attach BEFORE fork, so the child inherits the same mapping */
    int shmid = shmget(IPC_PRIVATE, sizeof(shared_buf),
                       IPC_CREAT | IPC_EXCL | S_IRUSR | S_IWUSR);
    if ( shmid == -1 ) {
        perror("shmget");
        abort();
    }
    shared_buf *buf = shmat(shmid, NULL, 0);
    if ( buf == (void *) -1 ) {
        perror("shmat");
        abort();
    }

    memset(buf->array, 0, sizeof(buf->array));
    if ( sem_init(&buf->items, SEM_PROC, 0) != 0 ||          /* nothing to consume yet */
         sem_init(&buf->spaces, SEM_PROC, BUF_SIZE) != 0 ) { /* every slot is free */
        perror("sem_init");
        abort();
    }

    cpid = fork();
    if ( cpid > 0 ) {                   /* parent: producer */
        while ( true ) {
            sem_wait(&buf->spaces);
            produce_item();
            sem_post(&buf->items);
        }
        /* never reached with while(true); this is the cleanup you'd write if the loop ended */
        waitpid(cpid, NULL, 0);
        sem_destroy(&buf->items);       /* destroy BEFORE detaching */
        sem_destroy(&buf->spaces);
        shmdt(buf);
        shmctl(shmid, IPC_RMID, NULL);
    } else if ( cpid == 0 ) {           /* child: consumer */
        while ( true ) {
            sem_wait(&buf->items);
            consume_item();
            sem_post(&buf->spaces);
        }
        shmdt(buf);
    } else {
        perror("fork");
        abort();
    }
    return 0;
}
/* ANSWER END */
