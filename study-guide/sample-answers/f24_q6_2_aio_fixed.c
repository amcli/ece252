/**
 * @file  f24_q6_2_aio_fixed.c
 * @brief Fall 2024 Q6.2 part 6 (and the part 5 bugs fixed): several aio_reads on ONE fd at once.
 * Starter-code patterns:
 *   lab3/fork/forkN.c / sem_simple.c  perror + abort error style, #define'd sizes
 * POSIX AIO (aio_read / aio_error / aio_return / aio_suspend) is NOT in the starter code
 * (lecture L28 API).
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>
#include <fcntl.h>
#include <unistd.h>
#include <aio.h>

#define FILE_PATH "testfile.txt"

/* ANSWER START */
#define BUFFER_SIZE 4096
#define NUM_READS 4             /* read 4 chunks of the same file concurrently */

int main(int argc, char **argv)
{
    int fd = open(FILE_PATH, O_RDONLY);
    if (fd < 0) {
        perror("open");
        exit(1);
    }

    /* ONE aiocb and ONE buffer per operation, on the heap, alive until completion.
       (The original's stack buffer and aiocb vanish when main returns, maybe mid-read.) */
    struct aiocb *reqs = calloc(NUM_READS, sizeof(struct aiocb));
    char *buffers = malloc(NUM_READS * BUFFER_SIZE);
    const struct aiocb *list[NUM_READS];

    for (int i = 0; i < NUM_READS; i++) {
        reqs[i].aio_fildes = fd;                        /* same fd for all four: fine */
        reqs[i].aio_buf = buffers + i * BUFFER_SIZE;     /* separate buffers */
        reqs[i].aio_nbytes = BUFFER_SIZE;
        reqs[i].aio_offset = (off_t)i * BUFFER_SIZE;     /* explicit, non-overlapping offsets */
        reqs[i].aio_sigevent.sigev_notify = SIGEV_NONE;  /* we poll; no async-unsafe printf */
        if (aio_read(&reqs[i]) < 0) {
            perror("aio_read");
            abort();
        }
        list[i] = &reqs[i];
    }

    /* ... do other work here ... then wait for EVERY request instead of sleep(2) */
    for (int i = 0; i < NUM_READS; i++) {
        while (aio_error(&reqs[i]) == EINPROGRESS) {
            aio_suspend(list, NUM_READS, NULL);         /* sleep until one finishes */
        }
        int err = aio_error(&reqs[i]);
        if (err != 0) {
            fprintf(stderr, "read %d failed: %s\n", i, strerror(err));
            continue;
        }
        ssize_t n = aio_return(&reqs[i]);               /* exactly once per request */
        printf("read %d: %zd bytes at offset %ld\n", i, n, (long)reqs[i].aio_offset);
    }                                                    /* a short read is normal: use n */

    free(buffers);                                       /* only after ALL are finished */
    free(reqs);
    close(fd);
    return 0;
}
/* ANSWER END */
