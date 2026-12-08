/**
 * @file  f22_q3_ad_server.c
 * @brief Fall 2022 Q3: accept forever; one DETACHED thread per request; recv a 4-byte
 *        service_id, send back get_current_price(service_id), close.
 * Starter-code patterns:
 *   lab2/pthreads/main.c  pass each thread its OWN argument memory (not &a_local_in_a_loop)
 * Sockets (accept / recv / send) are NOT in the starter code (lecture L07-L08 API).
 */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <unistd.h>
#include <pthread.h>
#include <arpa/inet.h>
#include <netinet/in.h>
#include <sys/socket.h>
#include <sys/wait.h>

volatile int quit = 0;
int get_current_price(int service_id) { return service_id * 1000 + 252; }

/* ANSWER START */
void *handle_request(void *a);   /* Function Prototype */

void loop(int socket) {
    while (!quit) {
        int *client = malloc(sizeof(int));      /* heap: each thread gets its own fd */
        *client = accept(socket, NULL, NULL);
        if (*client == -1) {
            free(client);
            continue;
        }
        pthread_t tid;
        pthread_create(&tid, NULL, handle_request, client);
        pthread_detach(tid);                    /* nobody will join it */
    }
}

void *handle_request(void *a) {
    int fd = *(int *)a;
    free(a);

    int32_t service_id;                         /* exactly 4 bytes */
    recv(fd, &service_id, sizeof(service_id), MSG_WAITALL); /* blocking, all 4 bytes */
    service_id = ntohl(service_id);             /* assumption: sent in network byte order */

    int32_t price = htonl(get_current_price(service_id));
    send(fd, &price, sizeof(price), 0);
    close(fd);
    return NULL;
}
/* ANSWER END */

static void *run_loop(void *p) { loop(*(int *)p); return NULL; }

int main(void)                  /* test harness: one listener, two clients */
{
    int s = socket(AF_INET, SOCK_STREAM, 0);
    struct sockaddr_in addr = { .sin_family = AF_INET, .sin_port = 0,
                                .sin_addr.s_addr = htonl(INADDR_LOOPBACK) };
    bind(s, (struct sockaddr *)&addr, sizeof addr);
    listen(s, 10);
    socklen_t len = sizeof addr;
    getsockname(s, (struct sockaddr *)&addr, &len);
    if (fork() == 0) {
        for (int id = 7; id <= 8; id++) {
            int c = socket(AF_INET, SOCK_STREAM, 0);
            connect(c, (struct sockaddr *)&addr, sizeof addr);
            int32_t req = htonl(id), resp;
            send(c, &req, 4, 0);
            recv(c, &resp, 4, MSG_WAITALL);
            printf("service %d -> price %d\n", id, ntohl(resp));
            close(c);
        }
        exit(0);
    }
    pthread_t t;
    pthread_create(&t, NULL, run_loop, &s);
    wait(NULL);
    return 0;
}
