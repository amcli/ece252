/**
 * @file  f24_q3_4_pizza_workers.c
 * @brief Fall 2024 Q3.4: dough/sauce/cheese workers hand ingredients to one maker.
 * Starter-code patterns:
 *   lab3/sem/sem_simple.c  sem_init / sem_wait / sem_post with error checks;
 *                          here pshared = 0 because these are threads in ONE process
 *   lab2/pthreads/main.c   struct thread_args, create/join loops
 */
#include <stdio.h>
#include <stdlib.h>
#include <semaphore.h>
#include <pthread.h>

#define NUM_PIZZAS 10

static void prepare(int x) { (void)x; }
static void make_pizza(int n) { printf("pizza %d\n", n); }

/* ANSWER START */
#define NUM_INGR 3              /* 0 = dough, 1 = sauce, 2 = cheese */
#define STORAGE 1               /* part 1: 1. part 2: K slots per ingredient */
#define SEM_THREAD 0            /* pshared = 0: threads of one process */

sem_t need[NUM_INGR];           /* init STORAGE: room at the maker for ingredient x */
sem_t got[NUM_INGR];            /* init 0: ingredient x is waiting at the maker */
sem_t maker_mutex;              /* init 1: protects stock[] */
int stock[NUM_INGR];

struct thread_args { int ingr; };

void *worker(void *arg)
{
    struct thread_args *p_in = arg;
    int x = p_in->ingr;
    for (int i = 0; i < NUM_PIZZAS; i++) {
        prepare(x);                     /* prepare BEFORE waiting: work ahead */
        sem_wait(&need[x]);             /* block only if the maker's storage is full */
        sem_wait(&maker_mutex);
        stock[x]++;                     /* give(x) */
        sem_post(&maker_mutex);
        sem_post(&got[x]);
    }
    return NULL;
}

void *maker(void *arg)
{
    for (int n = 0; n < NUM_PIZZAS; n++) {
        for (int x = 0; x < NUM_INGR; x++) {
            sem_wait(&got[x]);          /* one of each, order doesn't matter */
        }
        sem_wait(&maker_mutex);
        for (int x = 0; x < NUM_INGR; x++) {
            stock[x]--;
        }
        sem_post(&maker_mutex);
        make_pizza(n);
        for (int x = 0; x < NUM_INGR; x++) {
            sem_post(&need[x]);         /* room for the next one of each */
        }
    }
    return NULL;
}

int main(int argc, char **argv)
{
    pthread_t workers[NUM_INGR], maker_tid;
    struct thread_args in_params[NUM_INGR];

    for (int x = 0; x < NUM_INGR; x++) {
        if ( sem_init(&need[x], SEM_THREAD, STORAGE) != 0 ||
             sem_init(&got[x], SEM_THREAD, 0) != 0 ) {
            perror("sem_init");
            abort();
        }
    }
    if ( sem_init(&maker_mutex, SEM_THREAD, 1) != 0 ) {
        perror("sem_init");
        abort();
    }

    pthread_create(&maker_tid, NULL, maker, NULL);
    for (int x = 0; x < NUM_INGR; x++) {
        in_params[x].ingr = x;
        pthread_create(workers + x, NULL, worker, in_params + x);
    }
    for (int x = 0; x < NUM_INGR; x++) {
        pthread_join(workers[x], NULL);
    }
    pthread_join(maker_tid, NULL);

    for (int x = 0; x < NUM_INGR; x++) {
        sem_destroy(&need[x]);
        sem_destroy(&got[x]);
    }
    sem_destroy(&maker_mutex);
    return 0;
}
/* ANSWER END */
