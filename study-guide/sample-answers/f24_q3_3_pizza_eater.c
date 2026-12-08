/**
 * @file  f24_q3_3_pizza_eater.c
 * @brief Fall 2024 Q3.3: eaters wait on a condition variable for slices that makers add.
 * Starter-code patterns:
 *   lab2/pthreads/main.c  thread creation/join loop, struct thread_args per thread
 * pthread_mutex_t / pthread_cond_t are NOT in the starter code (lecture L21 API).
 */
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <pthread.h>

#define NUM_MAKERS 2
#define NUM_EATERS 4
#define PIZZAS_PER_MAKER 3
#define SLICES_PER_PIZZA 8
#define SLICES_PER_EATER ((NUM_MAKERS * PIZZAS_PER_MAKER * SLICES_PER_PIZZA) / NUM_EATERS)

static void make_pizza(void) { usleep(1000); }
static void eat(int id)       { (void)id; usleep(100); }

/* ANSWER START */
pthread_mutex_t table = PTHREAD_MUTEX_INITIALIZER;
pthread_cond_t cv = PTHREAD_COND_INITIALIZER;
int slices = 0;                          /* protected by table */

struct thread_args { int id; };

void *maker(void *arg)
{
    for (int i = 0; i < PIZZAS_PER_MAKER; i++) {
        make_pizza();                    /* slow work OUTSIDE the lock */
        pthread_mutex_lock(&table);
        slices += SLICES_PER_PIZZA;
        pthread_cond_broadcast(&cv);     /* 8 slices: wake every eater, not just one */
        pthread_mutex_unlock(&table);
    }
    return NULL;
}

void *eater(void *arg)
{
    struct thread_args *p_in = arg;
    for (int i = 0; i < SLICES_PER_EATER; i++) {
        pthread_mutex_lock(&table);
        while (slices == 0) {            /* WHILE: another eater may grab it first */
            pthread_cond_wait(&cv, &table);  /* unlocks while asleep, relocks on wake */
        }
        slices--;
        pthread_mutex_unlock(&table);
        eat(p_in->id);                   /* eat OUTSIDE the lock */
    }
    return NULL;
}

int main(int argc, char **argv)
{
    pthread_t makers[NUM_MAKERS], eaters[NUM_EATERS];
    struct thread_args in_params[NUM_EATERS];

    for (int i = 0; i < NUM_EATERS; i++) {
        in_params[i].id = i;
        pthread_create(&eaters[i], NULL, eater, in_params + i);
    }
    for (int i = 0; i < NUM_MAKERS; i++) {
        pthread_create(&makers[i], NULL, maker, NULL);
    }
    for (int i = 0; i < NUM_MAKERS; i++) { pthread_join(makers[i], NULL); }
    for (int i = 0; i < NUM_EATERS; i++) { pthread_join(eaters[i], NULL); }
    printf("all slices eaten, %d left on the table\n", slices);
    return 0;
}
/* ANSWER END */
