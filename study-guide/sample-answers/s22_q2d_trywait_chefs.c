/**
 * @file  s22_q2d_trywait_chefs.c
 * @brief Spring 2022 Q2d: chef_d (has dough) uses trywait to avoid deadlock.
 * Starter-code patterns: lab3/sem/sem_simple.c sem_t calls. sem_trywait is NOT in the starter
 * code: it returns 0 if it took the semaphore and -1 (errno EAGAIN) if it would block.
 */
#include <stdio.h>
#include <stdlib.h>
#include <semaphore.h>
#include <pthread.h>

#define ROUNDS 2000
sem_t supply, dough, sauce, cheese;
int pizzas = 0;
void makePizza(void) { pizzas++; }

/* ANSWER START */
void *chef_d(void *arg) {               /* has unlimited dough: needs sauce AND cheese */
    while (1) {
        sem_wait(&sauce);               /* block on one ingredient */
        if (sem_trywait(&cheese) == 0) {    /* exam's "trywait cheese" returning true */
            makePizza();
            sem_post(&supply);          /* ask the supplier for the next pair */
        } else {
            sem_post(&sauce);           /* put it back: it was dough+sauce, for chef_c */
        }
    }
    return NULL;
}
/* ANSWER END */

void *chef_s(void *a) { while (1) { sem_wait(&dough); if (sem_trywait(&cheese) == 0) { makePizza(); sem_post(&supply); } else sem_post(&dough); } return NULL; }
void *chef_c(void *a) { while (1) { sem_wait(&dough); if (sem_trywait(&sauce) == 0) { makePizza(); sem_post(&supply); } else sem_post(&dough); } return NULL; }
int main(void) {
    sem_init(&supply, 0, 1); sem_init(&dough, 0, 0); sem_init(&sauce, 0, 0); sem_init(&cheese, 0, 0);
    pthread_t t[3];
    pthread_create(&t[0], NULL, chef_d, NULL); pthread_create(&t[1], NULL, chef_s, NULL); pthread_create(&t[2], NULL, chef_c, NULL);
    for (int r = 0; r < ROUNDS; r++) {
        sem_wait(&supply);
        switch (rand() % 3) {
            case 0: sem_post(&dough); sem_post(&sauce); break;
            case 1: sem_post(&dough); sem_post(&cheese); break;
            default: sem_post(&sauce); sem_post(&cheese); break;
        }
    }
    sem_wait(&supply);                  /* the last pizza is done */
    printf("%d pizzas made from %d supplies\n", pizzas, ROUNDS);
    return 0;
}
