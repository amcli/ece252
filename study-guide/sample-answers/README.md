# Sample answers to the past ECE 252 finals

One C file per coding question from the Fall 2024, Fall 2022 and Spring 2022 finals.
Each one compiles cleanly with `-Wall -Wextra` and has been run; the study page shows the
code between the `ANSWER START` and `ANSWER END` markers. Everything outside those markers
is a stub of what the exam provided (for example `produce_item()`, the HTTP library in
S22 Q6) or a small test `main`, so the file runs on its own.

These are study answers written from the lecture notes, not official solutions. Where a
pattern comes from `starter_codes/`, the file's header comment says which file.

| File | Question | How to run it |
|---|---|---|
| `f24_q2_2_shm_prodcons.c` | F24 Q2.2 shared-memory producer-consumer | `./f24_q2_2_shm_prodcons` (exits after 20 items; then `ipcrm --all=shm`, because the exam's `while(true)` never reaches cleanup) |
| `f24_q3_1_hello_world.c` | F24 Q3.1 ordered output from threads | `./f24_q3_1_hello_world` |
| `f24_q3_2_nqueens.c` | F24 Q3.2 nqueens, per-thread counts | `./f24_q3_2_nqueens` (prints 92) |
| `f24_q3_3_pizza_eater.c` | F24 Q3.3 condition variable | `./f24_q3_3_pizza_eater` |
| `f24_q3_4_pizza_workers.c` | F24 Q3.4 semaphores | `./f24_q3_4_pizza_workers` |
| `f24_q6_1_curl_multi_fixed.c` | F24 Q6.1 cURL multi, fixed | `./f24_q6_1_curl_multi_fixed URL...` (`file:///path` works offline) |
| `f24_q6_2_aio_fixed.c` | F24 Q6.2 several AIO reads on one fd | needs `testfile.txt` in the current folder |
| `f22_q1_lab3_slots.c` | F22 Q1 Lab 3 redesign | `./f22_q1_lab3_slots URL...` |
| `f22_q2_1_service_ontario.c` | F22 Q2.1 priority barbershop | `./f22_q2_1_service_ontario` |
| `f22_q2_3_supervisor.c` | F22 Q2.3 condition variable | `./f22_q2_3_supervisor` |
| `f22_q3_ad_server.c` | F22 Q3 socket server | `./f22_q3_ad_server` (runs its own client) |
| `f22_q4_lumberjack.c` | F22 Q4 shm + threads + AIO | `./f22_q4_lumberjack`, then read `lumberjack.log` |
| `s22_q2a_detached_print.c` | S22 Q2a | `./s22_q2a_detached_print` |
| `s22_q2b_cv_buffer.c` | S22 Q2b one condition variable | `./s22_q2b_cv_buffer` |
| `s22_q2d_trywait_chefs.c` | S22 Q2d trywait | `./s22_q2d_trywait_chefs` |
| `s22_q4_sieve.c` | S22 Q4 sieve with semaphores | `./s22_q4_sieve` (prints 78498) |
| `s22_q5_groups.c` | S22 Q5 condition variables | `./s22_q5_groups` (prints 0 conflicts) |
| `s22_q6_poll_mycurl.c` | S22 Q6 poll | `./s22_q6_poll_mycurl` |

Build them all with `make`.
