/**
 * @file  s22_q2b_cv_buffer.c
 * @brief Spring 2022 Q2b: bounded buffer with ONE condition variable `cond` and int filled.
 * pthread_mutex_t / pthread_cond_t are NOT in the starter code (lecture L21 API).
 */
#include <stdio.h>
#include <stdlib.h>
#include <pthread.h>

#define ITEMS_EACH 1000
long sum = 0;

/* ANSWER START */
#define n 4
int buffer[n];
int pIndex = 0, cIndex = 0;
int filled = 0;                         /* replaces both semaphores */
pthread_mutex_t mutex = PTHREAD_MUTEX_INITIALIZER;
pthread_cond_t cond = PTHREAD_COND_INITIALIZER;

void put(int data) {
    pthread_mutex_lock(&mutex);
    while (filled == n) {               /* full: wait */
        pthread_cond_wait(&cond, &mutex);
    }
    buffer[pIndex] = data;
    pIndex = (pIndex + 1) % n;
    filled++;
    pthread_cond_broadcast(&cond);      /* ONE cv for "not full" AND "not empty": signal */
    pthread_mutex_unlock(&mutex);       /* could wake another producer and get lost */
}

int get(void) {
    pthread_mutex_lock(&mutex);
    while (filled == 0) {               /* empty: wait */
        pthread_cond_wait(&cond, &mutex);
    }
    int data = buffer[cIndex];
    cIndex = (cIndex + 1) % n;
    filled--;
    pthread_cond_broadcast(&cond);
    pthread_mutex_unlock(&mutex);
    return data;
}
/* ANSWER END */

void *prod(void *a) { for (int i = 1; i <= ITEMS_EACH; i++) put(i); return NULL; }
void *cons(void *a) { long s = 0; for (int i = 0; i < ITEMS_EACH; i++) s += get();
                      pthread_mutex_lock(&mutex); sum += s; pthread_mutex_unlock(&mutex); return NULL; }
int main(void) {
    pthread_t t[6];
    for (int i = 0; i < 3; i++) { pthread_create(&t[i], NULL, prod, NULL); pthread_create(&t[3+i], NULL, cons, NULL); }
    for (int i = 0; i < 6; i++) pthread_join(t[i], NULL);
    printf("sum %ld (expected %ld)\n", sum, 3L * ITEMS_EACH * (ITEMS_EACH + 1) / 2);
    return 0;
}
