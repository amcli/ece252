# Build every sample answer:  make      Run one:  ./s22_q4_sieve
# Needs: gcc, pthreads, and libcurl headers for the two cURL answers
#   (Ubuntu: sudo apt install libcurl4-openssl-dev)
CC = gcc
CFLAGS = -Wall -Wextra -Wno-unused-parameter -Wno-unused-result -std=gnu11 -g -pthread

SRCS := $(wildcard *.c)
BINS := $(SRCS:.c=)

all: $(BINS)

f24_q6_1_curl_multi_fixed f22_q1_lab3_slots: LDLIBS += -lcurl
f24_q6_2_aio_fixed f22_q4_lumberjack: LDLIBS += -lrt

%: %.c
	$(CC) $(CFLAGS) $< -o $@ $(LDLIBS)

clean:
	rm -f $(BINS) output.txt lumberjack.log

.PHONY: all clean
