/**
 * @file  f24_q3_2_nqueens.c
 * @brief Fall 2024 Q3.2: approach 1 (per-thread count, summed after join) vs approach 2 (mutex).
 * Starter-code patterns:
 *   lab2/pthreads/main.c  struct thread_args in, malloc'd struct thread_ret out, join into a
 *                         typed pointer through (void **), free after use
 * Approach 2 uses pthread_mutex_t, which is NOT in the starter code (lecture L15 API).
 */
#include <stdio.h>
#include <stdlib.h>
#include <pthread.h>

#define N 8                     /* board size: 8x8 has 92 solutions */

static int safe(const int *cols, int row, int col)
{
    for (int r = 0; r < row; r++) {
        if (cols[r] == col || abs(cols[r] - col) == row - r) {
            return 0;
        }
    }
    return 1;
}

/* ANSWER START */
#define NUM_THREADS N           /* thread i places the row-0 queen in column i */

struct thread_args { int first_col; };
struct thread_ret  { long count; };      /* approach 1: a private counter per thread */

long total = 0;                          /* approach 2: one shared counter */
pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;

static long solve(int *cols, int row, int use_mutex)
{
    if (row == N) {                      /* a valid position */
        if (use_mutex) {
            pthread_mutex_lock(&lock);   /* approach 2: serialises EVERY increment */
            total++;
            pthread_mutex_unlock(&lock);
        }
        return 1;
    }
    long found = 0;
    for (int c = 0; c < N; c++) {
        if (safe(cols, row, c)) {
            cols[row] = c;
            found += solve(cols, row + 1, use_mutex);
        }
    }
    return found;
}

void *do_work(void *arg)
{
    struct thread_args *p_in = arg;
    struct thread_ret *p_out = malloc(sizeof(struct thread_ret));
    int cols[N];                         /* on this thread's own stack */
    cols[0] = p_in->first_col;
    p_out->count = solve(cols, 1, 0);    /* approach 1: no sharing, no lock */
    return ((void *)p_out);
}

int main(int argc, char **argv)
{
    pthread_t *p_tids = malloc(sizeof(pthread_t) * NUM_THREADS);
    struct thread_args in_params[NUM_THREADS];
    struct thread_ret *p_results[NUM_THREADS];
    long sum = 0;

    for (int i = 0; i < NUM_THREADS; i++) {
        in_params[i].first_col = i;
        pthread_create(p_tids + i, NULL, do_work, in_params + i);
    }
    for (int i = 0; i < NUM_THREADS; i++) {
        pthread_join(p_tids[i], (void **)&(p_results[i]));
        sum += p_results[i]->count;      /* the reduction happens once, in main */
        free(p_results[i]);              /* the exam's version never frees: a leak */
    }
    free(p_tids);
    printf("approach 1: %ld solutions\n", sum);
    return 0;
}
/* ANSWER END */
