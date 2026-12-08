/**
 * @file  s22_q4_sieve.c
 * @brief Spring 2022 Q4: replace the busy-wait flags (go, done) with semaphores so
 *        N_THREAD = 10 works. Lines marked // SYNC in the exam are the ones changed.
 * Starter-code patterns:
 *   lab2/pthreads/main.c   one argument slot per thread (id[i]), create/join loops
 *   lab3/sem/sem_simple.c  semaphores as signals between workers (init 0)
 */
#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>
#include <semaphore.h>
#include <pthread.h>

/* ANSWER START */
#define N_THREAD 10
int id[N_THREAD];

#define N 1000000
bool *prime = NULL;
int factor;
sem_t go[N_THREAD];             /* init 0: main -> thread i, "sieve the next factor" */
sem_t done;                     /* init 0: thread -> main, counts finished slices */

void *sieve(void *arg) {
    int id = *(int *)arg;
    // this thread's slice of the array
    int start = (double)N/N_THREAD*id;
    int end = (double)N/N_THREAD*(id+1);

    // initialize all entries to true
    for(int i=start; i<end; i++) prime[i] = true;
    sem_post(&done);                            // SYNC: was done = true

    while(1) {
        sem_wait(&go[id]);                      // SYNC: was while(!go);

        // remove multiples of factor from array slice
        int multiple = (start+factor-1)/factor*factor;
        if(2*factor > multiple) multiple = 2*factor;
        for(int i=multiple; i<end; i+=factor)
            prime[i] = false;

        sem_post(&done);                        // SYNC: was go = false; done = true;
    }
}

int main() {
    prime = malloc(N*sizeof(bool));
    sem_init(&done, 0, 0);
    for(int i=0; i<N_THREAD; i++) sem_init(&go[i], 0, 0);

    pthread_t tid[N_THREAD];
    for(int i=0; i<N_THREAD; i++) {
        id[i] = i;
        pthread_create(&tid[i], NULL, sieve, &id[i]);
    }

    for(int i=0; i<N_THREAD; i++) sem_wait(&done);  // SYNC: wait for ALL 10 inits
    prime[0] = false; prime[1] = false;

    // iterate from 2 to sqrt(N)
    for(int i=2; i<=(N-1)/i; i++)
        if(prime[i]) {
            factor = i;                         // written BEFORE any go is posted

            for(int t=0; t<N_THREAD; t++) sem_post(&go[t]);   // SYNC: wake each thread once
            for(int t=0; t<N_THREAD; t++) sem_wait(&done);    // SYNC: wait for all 10
        }
    /* ... rest of main unchanged ... */
/* ANSWER END */
    int count = 0;
    for (int i = 0; i < N; i++) count += prime[i];
    printf("%d primes below %d (expected 78498)\n", count, N);
    return 0;
}
