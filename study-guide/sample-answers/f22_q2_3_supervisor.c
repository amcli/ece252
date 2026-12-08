/**
 * @file  f22_q2_3_supervisor.c
 * @brief Fall 2022 Q2.3: main must not call clean_up() until tasks_done == total_tasks.
 * pthread_mutex_t / pthread_cond_t are NOT in the starter code (lecture L21 API).
 */
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <pthread.h>

#define N 4
static pthread_t tids[N];
void do_task(void *task) { usleep(1000 * (1 + (long)task % 3)); }

/* ANSWER START */
pthread_cond_t cv;
pthread_mutex_t lock;
int tasks_done = 0;
int total_tasks = 10;

void *worker(void *task) {
    do_task(task);
    pthread_mutex_lock(&lock);
    tasks_done++;
    if (tasks_done == total_tasks) {
        pthread_cond_signal(&cv);       /* only one waiter (main), so signal is enough */
    }
    pthread_mutex_unlock(&lock);
    pthread_exit(NULL);
}

void init(void);
void start_workers(void);
void clean_up(void);

int main(int argc, char **argv) {
    init();                             /* Initialize cv, lock */
    start_workers();                    /* Start N worker() threads */

    pthread_mutex_lock(&lock);
    while (tasks_done < total_tasks) {  /* also correct if every worker finished already */
        pthread_cond_wait(&cv, &lock);
    }
    pthread_mutex_unlock(&lock);

    clean_up();
    return 0;
}
/* ANSWER END */

void init(void) { pthread_cond_init(&cv, NULL); pthread_mutex_init(&lock, NULL); }
static void *many(void *a) { (void)a; return NULL; }
void start_workers(void) {
    /* 10 tasks on detached threads, so nobody joins them */
    for (long i = 0; i < total_tasks; i++) {
        pthread_t t; pthread_create(&t, NULL, worker, (void *)i); pthread_detach(t);
    }
    (void)tids; (void)many;
}
void clean_up(void) { printf("clean_up() ran with tasks_done = %d\n", tasks_done); }
