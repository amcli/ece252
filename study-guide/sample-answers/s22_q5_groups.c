/**
 * @file  s22_q5_groups.c
 * @brief Spring 2022 Q5: pick an UNUSED resource of the group, waiting on a condition
 *        variable while both are in use. pthread_cond_t is NOT in the starter code (L21 API).
 */
#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>
#include <unistd.h>
#include <pthread.h>

#define N_ITER 20
int conflicts = 0;
/* test harness only: run the exam's 1-2 s holds 1000x faster */
#define usleep(us) usleep((us) / 1000)

/* ANSWER START */
#define N_GROUP 2
int group[N_GROUP][2];
bool inUse[N_GROUP][2];
pthread_mutex_t groupMutex[N_GROUP];
pthread_cond_t groupCond[N_GROUP];              /* ADDED: one cv per group */

void prettyPrint(int myId, int index, int subIndex);

void *worker(void *arg) {
    int myId = *(int *)arg;

    for(int i=0; i<N_ITER; i++) {
        int index = rand() % N_GROUP; // pick group

        pthread_mutex_lock(&groupMutex[index]);
        while (inUse[index][0] && inUse[index][1]) {          // both taken: wait
            pthread_cond_wait(&groupCond[index], &groupMutex[index]);
        }
        int subIndex = inUse[index][0] ? 1 : 0;               // the free one

        prettyPrint(myId, index, subIndex);
        inUse[index][subIndex] = true;
        group[index][subIndex] = myId;
        pthread_mutex_unlock(&groupMutex[index]);

        usleep(rand() % 1000000 + 1000000);

        pthread_mutex_lock(&groupMutex[index]);
        inUse[index][subIndex] = false;
        pthread_cond_signal(&groupCond[index]);  // one unit freed: wake one waiter
        pthread_mutex_unlock(&groupMutex[index]);
    }
    return NULL;
}

int main(int argc, char *argv[]) {
    // initialize groups
    for(int i=0; i<N_GROUP; i++) {
        for(int j=0; j<2; j++)
            inUse[i][j] = false;
        pthread_mutex_init(&groupMutex[i], NULL);
        pthread_cond_init(&groupCond[i], NULL);  // ADDED
    }
    /* ... start 4 worker threads, join 4 worker threads ... */
/* ANSWER END */
    pthread_t t[4]; int ids[4];
    for (int i = 0; i < 4; i++) { ids[i] = i; pthread_create(&t[i], NULL, worker, &ids[i]); }
    for (int i = 0; i < 4; i++) pthread_join(t[i], NULL);
    printf("%d conflicts in %d acquisitions\n", conflicts, 4 * N_ITER);
    return 0;
}

void prettyPrint(int myId, int index, int subIndex) {
    if (inUse[index][subIndex]) { conflicts++; printf("t%d --> group[%d][%d] ** conflict with t%d\n", myId, index, subIndex, group[index][subIndex]); }
}
