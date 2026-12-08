/**
 * @file  f24_q3_1_hello_world.c
 * @brief Fall 2024 Q3.1 part 2: keep the computation parallel, make the output ordered.
 * Starter-code patterns:
 *   lab2/pthreads/main.c  struct thread_args / struct thread_ret, the thread mallocs its result,
 *                         pthread_join(..., (void **)&(p_results[i])), main frees the results
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>

/* ANSWER START */
#define NUM_THREADS 13
static const char *MSG = "Hello, world!";       /* 13 chars: one per thread */

struct thread_args {            /* thread input parameters struct */
    int id;
};

struct thread_ret {             /* thread return values struct */
    char part[8];
};

void *do_work(void *arg)
{
    struct thread_args *p_in = arg;
    struct thread_ret *p_out = malloc(sizeof(struct thread_ret));
                                /* the root thread will need to free the memory */
    /* ... the expensive computation runs here, fully in parallel ... */
    p_out->part[0] = MSG[p_in->id];
    p_out->part[1] = '\0';
    return ((void *)p_out);     /* do NOT print here: that's what scrambles the output */
}

int main(int argc, char **argv)
{
    pthread_t *p_tids = malloc(sizeof(pthread_t) * NUM_THREADS);
    struct thread_args in_params[NUM_THREADS];  /* one element per thread: never &i */
    struct thread_ret *p_results[NUM_THREADS];

    for (int i = 0; i < NUM_THREADS; i++) {
        in_params[i].id = i;
        pthread_create(p_tids + i, NULL, do_work, in_params + i);
    }

    /* join IN ORDER: printing waits for thread i, computing never did */
    for (int i = 0; i < NUM_THREADS; i++) {
        pthread_join(p_tids[i], (void **)&(p_results[i]));
        printf("%s", p_results[i]->part);
    }
    printf("\n");

    free(p_tids);
    for (int i = 0; i < NUM_THREADS; i++) {
        free(p_results[i]);
    }
    return 0;
}
/* ANSWER END */
