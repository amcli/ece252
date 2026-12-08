/**
 * @file  s22_q2a_detached_print.c
 * @brief Spring 2022 Q2a: change main() only, so the detached slowPrint thread prints Hello.
 */
#include <stdio.h>
#include <unistd.h>
#include <pthread.h>

void *slowPrint(void *arg) {
    pthread_detach(pthread_self());
    sleep(1);
    printf("Hello\n");
    return NULL;
}

/* ANSWER START */
int main(int argc, char *argv[]) {
    pthread_t tid;

    pthread_create(&tid, NULL, slowPrint, NULL);

    pthread_exit(NULL);     /* main's thread ends, the process lives on until the last
                               thread ends. NOT pthread_join: the thread detaches itself,
                               and joining a detached thread is undefined. */
}
/* ANSWER END */
