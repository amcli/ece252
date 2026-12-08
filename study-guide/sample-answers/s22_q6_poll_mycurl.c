/**
 * @file  s22_q6_poll_mycurl.c
 * @brief Spring 2022 Q6: keep up to 4 HTTP requests in flight, poll() for responses.
 *        The exam's HTTP library is stubbed with pipes + delayed writer threads, so the
 *        poll() loop below really runs.
 * Starter-code patterns:
 *   lab5/curl_multi/curl_multi_test.c  same shape as the multi interface: start several
 *                                      requests, wait for any fd, handle what's ready,
 *                                      start more, loop while work remains
 * poll() is NOT in the starter code (lecture L26 API).
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <poll.h>
#include <pthread.h>

/* --- stub of the exam's HTTP API ------------------------------------------------------- */
typedef struct { int fds[2]; int page; } HTTP;
static void *server(void *a) {
    HTTP *h = a; usleep((rand() % 50) * 1000);
    char body[64]; int n = snprintf(body, sizeof body, "<title>Page %d</title>", h->page);
    write(h->fds[1], body, n); close(h->fds[1]); return NULL;
}
HTTP *httpRequest(const char *host, const char *req) {
    HTTP *h = malloc(sizeof *h); pipe(h->fds); h->page = atoi(strrchr(req, '=') + 1);
    pthread_t t; pthread_create(&t, NULL, server, h); pthread_detach(t); return h;
}
int httpGetFd(HTTP *h) { return h->fds[0]; }
ssize_t httpReceive(HTTP *h, char *page, size_t size) {
    size_t got = 0; ssize_t r;
    while ((r = read(h->fds[0], page + got, size - got)) > 0) got += r;
    return r < 0 ? -1 : (ssize_t)got;
}
const char *httpTitle(char *page, ssize_t bytes) {
    page[bytes] = 0; char *s = strstr(page, "<title>"), *e = strstr(page, "</title>");
    if (!s || !e) { return "?"; }
    *e = 0; return s + 7;
}
void httpClose(HTTP *h) { close(h->fds[0]); free(h); }

/* ANSWER START */
#define MAX_REQ 4

int main(int argc, char *argv[]) {
    const int nPage = 8;
    struct pollfd pfd[MAX_REQ];         /* pfd[k] and http[k] describe the same request */
    HTTP *http[MAX_REQ];
    int count = 0;                      /* requests in flight */
    int next = 0;                       /* next page to request */

    while (next < nPage || count > 0) {
        /* top up: start requests until 4 are in flight */
        while (count < MAX_REQ && next < nPage) {
            // send request
            const char *hostname = "ece.uwaterloo.ca";
            char request[64];
            sprintf(request, "~arrmorto/teach/ece252-1225-final?page=%d", next);
            http[count] = httpRequest(hostname, request);
            printf("%s/%s\n", hostname, request);
            pfd[count].fd = httpGetFd(http[count]);
            pfd[count].events = POLLIN;
            count++;
            next++;
        }

        if (poll(pfd, count, -1) < 0) {  /* block until at least one response is ready */
            perror("poll");
            exit(1);
        }

        for (int k = count - 1; k >= 0; k--) {          /* backwards: safe to compact */
            if (pfd[k].revents & (POLLIN | POLLHUP)) {
                // receive response
                const size_t pageSize = 64*1024;
                char page[pageSize];
                ssize_t bytes;
                if ((bytes = httpReceive(http[k], page, pageSize)) >= 0)
                    printf("page title: %s\n", httpTitle(page, bytes));
                else
                    printf("page failed\n");

                httpClose(http[k]);
                count--;                                /* move the last one into the hole */
                pfd[k] = pfd[count];
                http[k] = http[count];
            }
        }
    }
    return 0;
}
/* ANSWER END */
