/**
 * @file  f24_q6_1_curl_multi_fixed.c
 * @brief Fall 2024 Q6.1: the buggy program, fixed. Downloads every URL in argv concurrently and
 *        appends each response to output.txt.
 * Starter-code patterns:
 *   lab5/curl_multi/curl_multi_test.c  init(cm, i) helper, curl_multi_perform then
 *                                      do { curl_multi_wait; curl_multi_perform } while (still_running),
 *                                      drain curl_multi_info_read, CURLOPT_PRIVATE / CURLINFO_PRIVATE
 *   lab4/curl_xml/main.c               RECV_BUF + write_cb_curl3 (appends at buf + size, grows with
 *                                      realloc), recv_buf_init / recv_buf_cleanup
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <fcntl.h>
#include <unistd.h>
#include <curl/multi.h>

/* ANSWER START */
#define BUF_SIZE 1048576        /* 1M, same as lab4 */
#define BUF_INC  524288         /* 0.5M */
#define MAX_WAIT_MSECS 30*1000  /* same as lab5 */
#define max(a, b) ((a) > (b) ? (a) : (b))

typedef struct recv_buf2 {
    char *buf;                  /* memory to hold a copy of received data */
    size_t size;                /* size of valid data in buf in bytes */
    size_t max_size;            /* max capacity of buf in bytes */
} RECV_BUF;

/* lab4's callback. Fixes bug 1: append at buf + size, never past max_size. */
size_t write_cb_curl3(char *p_recv, size_t size, size_t nmemb, void *p_userdata)
{
    size_t realsize = size * nmemb;
    RECV_BUF *p = (RECV_BUF *)p_userdata;

    if (p->size + realsize + 1 > p->max_size) {
        size_t new_size = p->max_size + max(BUF_INC, realsize + 1);
        char *q = realloc(p->buf, new_size);
        if (q == NULL) {
            perror("realloc");
            return 0;           /* anything != realsize makes curl abort this transfer */
        }
        p->buf = q;
        p->max_size = new_size;
    }
    memcpy(p->buf + p->size, p_recv, realsize);
    p->size += realsize;
    p->buf[p->size] = 0;
    return realsize;
}

int recv_buf_init(RECV_BUF *ptr, size_t max_size)
{
    ptr->buf = malloc(max_size);
    if (ptr->buf == NULL) {
        return 2;
    }
    ptr->size = 0;
    ptr->max_size = max_size;
    return 0;
}

int recv_buf_cleanup(RECV_BUF *ptr)
{
    free(ptr->buf);
    ptr->size = 0;
    ptr->max_size = 0;
    return 0;
}

/* lab5's init(). Fixes bug 4: a NEW easy handle per URL. */
static void init(CURLM *cm, const char *url, RECV_BUF *p)
{
    CURL *eh = curl_easy_init();
    curl_easy_setopt(eh, CURLOPT_WRITEFUNCTION, write_cb_curl3);
    curl_easy_setopt(eh, CURLOPT_WRITEDATA, (void *)p);
    curl_easy_setopt(eh, CURLOPT_PRIVATE, (void *)p);  /* find the buffer again when DONE */
    curl_easy_setopt(eh, CURLOPT_URL, url);
    curl_easy_setopt(eh, CURLOPT_USERAGENT, "libcurl-agent/1.0");
    curl_multi_add_handle(cm, eh);
}

int main(int argc, char **argv)
{
    CURLM *cm = NULL;
    CURL *eh = NULL;
    CURLMsg *msg = NULL;
    int still_running = 0, msgs_left = 0;

    /* Fix bug 2: write access + create the file if it doesn't exist */
    int outputfd = open("output.txt", O_WRONLY | O_CREAT | O_APPEND, 0644);
    if (outputfd == -1) {
        perror("open");
        abort();
    }
    RECV_BUF *bufs = malloc((argc - 1) * sizeof(RECV_BUF));

    curl_global_init(CURL_GLOBAL_DEFAULT);       /* Fix bug 3: init before any handle */
    cm = curl_multi_init();

    for (int i = 1; i < argc; ++i) {
        if (recv_buf_init(&bufs[i-1], BUF_SIZE) != 0) {
            fprintf(stderr, "recv_buf_init failed\n");
            abort();
        }
        init(cm, argv[i], &bufs[i-1]);
    }

    /* Fix bug 5: keep driving the transfers until none are running */
    curl_multi_perform(cm, &still_running);
    do {
        int numfds = 0;
        int res = curl_multi_wait(cm, NULL, 0, MAX_WAIT_MSECS, &numfds);
        if (res != CURLM_OK) {
            fprintf(stderr, "error: curl_multi_wait() returned %d\n", res);
            return EXIT_FAILURE;
        }
        curl_multi_perform(cm, &still_running);
    } while (still_running);

    while ((msg = curl_multi_info_read(cm, &msgs_left))) {
        if (msg->msg == CURLMSG_DONE) {
            eh = msg->easy_handle;
            char *priv = NULL;
            curl_easy_getinfo(eh, CURLINFO_PRIVATE, &priv);
            RECV_BUF *p = (RECV_BUF *)priv;

            if (msg->data.result != CURLE_OK) {
                fprintf(stderr, "CURL error code: %d\n", msg->data.result);
            } else {
                write(outputfd, p->buf, p->size);  /* Fix bug 6: the bytes received, not BUF_SIZE */
            }
            /* Fix bug 7: remove AND clean up every finished handle, success or failure,
               and only for DONE messages (lab5's `continue` skips this: same leak) */
            curl_multi_remove_handle(cm, eh);
            curl_easy_cleanup(eh);
        } else {
            fprintf(stderr, "error: after curl_multi_info_read(), CURLMsg=%d\n", msg->msg);
        }
    }

    for (int i = 0; i < argc - 1; i++) {
        recv_buf_cleanup(&bufs[i]);
    }
    free(bufs);
    close(outputfd);                             /* Fix bug 8 */
    curl_multi_cleanup(cm);
    curl_global_cleanup();
    return 0;
}
/* ANSWER END */
