/**
 * @file  f22_q2_1_service_ontario.c
 * @brief Fall 2022 Q2.1: barbershop with Priority Requesters, Other Requesters and a Worker.
 * Starter-code patterns:
 *   lab3/sem/sem_simple.c  sem_t only (no mutex type needed: a semaphore initialised to 1)
 *   lab2/pthreads/main.c   struct thread_args, create/join loops
 * The exam asks for pseudocode; this is the same logic in C, so you can run it.
 */
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <semaphore.h>
#include <pthread.h>

#define NUM_PRIORITY 3
#define NUM_OTHER 9

static int served_priority = 0, served_other = 0, left = 0;
static void request_help(int prio) { if (prio) served_priority++; else served_other++; usleep(500); }
static void help_requester(void)   { usleep(2000); }

/* ANSWER START */
#define N_CHAIRS 3              /* n in the exam */

sem_t mutex;                    /* 1: protects the three counters */
sem_t worker;                   /* 0: requesters wake the worker (reversed, as the hint says) */
sem_t priority_q;               /* 0: worker calls the next priority requester */
sem_t other_q;                  /* 0: worker calls the next other requester */
int requesters = 0;             /* everyone inside, priority ones included */
int priorities = 0;             /* priority requesters waiting to be called */
int others = 0;                 /* other requesters waiting to be called */

void *other_requester(void *arg)
{
    sem_wait(&mutex);
    if (requesters >= N_CHAIRS + 1) {   /* >=, not ==: priority ones can push it past n+1 */
        left++;
        sem_post(&mutex);               /* unlock before leaving! */
        return NULL;
    }
    requesters++;
    others++;
    sem_post(&mutex);

    sem_post(&worker);
    sem_wait(&other_q);
    request_help(0);

    sem_wait(&mutex);
    requesters--;
    sem_post(&mutex);
    return NULL;
}

void *priority_requester(void *arg)
{
    sem_wait(&mutex);                   /* never leaves, but still counts */
    requesters++;
    priorities++;
    sem_post(&mutex);

    sem_post(&worker);
    sem_wait(&priority_q);
    request_help(1);

    sem_wait(&mutex);
    requesters--;
    sem_post(&mutex);
    return NULL;
}

void *worker_thread(void *arg)
{
    while (1) {
        sem_wait(&worker);              /* sleep until someone arrives */
        sem_wait(&mutex);
        if (priorities > 0) {           /* the scoreboard decides whom to call */
            priorities--;
            sem_post(&priority_q);
        } else {
            others--;
            sem_post(&other_q);
        }
        sem_post(&mutex);
        help_requester();
    }
    return NULL;
}
/* ANSWER END */

int main(int argc, char **argv)
{
    pthread_t w, t[NUM_PRIORITY + NUM_OTHER];
    sem_init(&mutex, 0, 1);
    sem_init(&worker, 0, 0);
    sem_init(&priority_q, 0, 0);
    sem_init(&other_q, 0, 0);
    pthread_create(&w, NULL, worker_thread, NULL);
    for (int i = 0; i < NUM_PRIORITY + NUM_OTHER; i++) {
        pthread_create(&t[i], NULL, (i % 4 == 0) ? priority_requester : other_requester, NULL);
        usleep(300);
    }
    for (int i = 0; i < NUM_PRIORITY + NUM_OTHER; i++) {
        pthread_join(t[i], NULL);
    }
    printf("served %d priority, %d other; %d others left; %d still inside\n",
           served_priority, served_other, left, requesters);
    return 0;                           /* returning ends the worker too */
}
