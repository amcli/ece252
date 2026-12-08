/* Data for syntax.html. Every function name and constant here is compile-checked against the real
   headers by check-syntax.js, every template is compiled (and most are run), and "on the sheet" is
   computed from lectures/referencesheet/ece252-referencesheet.tex, not typed by hand.
   Fields: f = functions {s: signature, r: what it returns, n: note, m: 1 if a macro/builtin (not address-checked)}
           k = constants [name, meaning, skipCheck?]   code = complete program (String.raw)   run = run it in the check */
const R = String.raw;
const LIBS = [
{id:'build', name:'Compiling, running, debugging', grp:'ink', lec:'L01, L22', link:'',
 inc:[], flow:['write .c','gcc … -o prog','./prog','valgrind ./prog','fix, repeat'],
 f:[],
 k:[['-std=c99','Course default. Strict C99 hides some POSIX functions; add #define _XOPEN_SOURCE 700 above the includes, or use -std=gnu99',1],
    ['-g','Debug symbols, so Valgrind and gdb name source lines',1],
    ['-Wall -Wextra','Warnings: most bugs on this page show up as one',1],
    ['-pthread','Threads, mutexes, condition variables, semaphores',1],
    ['-lcurl','libcurl (easy and multi)',1],
    ['-lrt','POSIX AIO. Built into glibc since 2.34, but harmless and needed on older systems',1],
    ['-levent','libevent. Add -levent_pthreads for evthread_use_pthreads()',1],
    ['-lcrypto','OpenSSL, e.g. SHA256() in the lab 5 starter',1]],
 code:R`# compile: flags first, source, output name, then libraries LAST
gcc -std=gnu99 -Wall -Wextra -g -pthread prog.c -o prog -lcurl
./prog

# memory errors and leaks (Memcheck)
valgrind --leak-check=full ./prog
# data races, lock-order problems, pthread misuse
valgrind --tool=helgrind ./prog

# System V IPC that outlived your program
ipcs -m            # shared memory      ipcs -q   # message queues
ipcrm -m <shmid>   # remove one         ipcrm --all=shm

# processes: STAT Z = zombie
ps -eo pid,ppid,stat,cmd | grep prog
kill -SIGTERM <pid>`, lang:'sh',
 traps:['Put -l libraries after the source file: gcc links left to right, so -lcurl before prog.c can fail with "undefined reference".',
        'Strict -std=c99 hides POSIX declarations such as usleep and sigaction; you get "implicit declaration" warnings and possibly wrong return types. Use -std=gnu99 or a feature-test macro.',
        'Valgrind "definitely lost" is your leak. "Still reachable" at exit is usually fine. Helgrind needs at least one write to report a race.']},

{id:'c', name:'C toolkit: memory, strings, output', grp:'red', lec:'L01', link:'',
 inc:['stdio.h','stdlib.h','string.h','errno.h','unistd.h'],
 flow:['malloc / calloc','check for NULL','use','free once','set pointer to NULL'],
 f:[{s:'void *malloc( size_t num_bytes );',r:'pointer, or NULL',n:'Contents are garbage. Use sizeof: malloc( n * sizeof( int ) ).'},
    {s:'void *calloc( size_t num, size_t size );',r:'pointer to zeroed memory, or NULL',n:'Zeroes every byte.'},
    {s:'void *realloc( void *ptr, size_t new_size );',r:'new pointer, or NULL (old block still valid)',n:'Assign to a temporary first, or a failure leaks the old block.'},
    {s:'void free( void *p );',r:'nothing',n:'free( NULL ) is fine. Freeing twice, or using after free, is undefined.'},
    {s:'void *memcpy( void *dest, const void *src, size_t n );',r:'dest',n:'Regions must not overlap.'},
    {s:'void *memmove( void *dest, const void *src, size_t n );',r:'dest',n:'Like memcpy, but overlap is allowed.'},
    {s:'void *memset( void *mem, int value, size_t n );',r:'mem',n:'Byte-wise: memset( ints, 1, … ) does not make each int 1. Use it for 0.'},
    {s:'size_t strlen( const char *s );',r:'length without the terminator',n:'malloc( strlen( s ) + 1 ) to copy a string.'},
    {s:'size_t strnlen( const char *s, size_t max );',r:'length, at most max',n:''},
    {s:'int strncmp( const char *a, const char *b, size_t max );',r:'0 if equal',n:'0 means equal: if ( strncmp(…) == 0 ).'},
    {s:'char *strncpy( char *dest, const char *src, size_t n );',r:'dest',n:'Does not terminate if src is n or longer.'},
    {s:'char *strstr( const char *haystack, const char *needle );',r:'pointer to the match, or NULL',n:''},
    {s:'int printf( const char *fmt, ... );',r:'characters printed',n:''},
    {s:'int sprintf( char *buf, const char *fmt, ... );',r:'characters written',n:'No size limit: prefer snprintf.'},
    {s:'int snprintf( char *buf, size_t size, const char *fmt, ... );',r:'characters it wanted to write',n:'Never writes more than size bytes, terminator included.'},
    {s:'int puts( const char *s );',r:'non-negative, or EOF',n:'Adds a newline.'},
    {s:'int atoi( const char *s );',r:'the int (0 if it is not a number)',n:'No error reporting: atoi("abc") and atoi("0") both give 0.'},
    {s:'long strtol( const char *s, char **end, int base );',r:'the long',n:'Use when you must detect bad input.'},
    {s:'int rand( void );',r:'0 … RAND_MAX',n:'rand() % n for 0 … n-1. Seed once with srand( time( NULL ) ).'},
    {s:'void srand( unsigned int seed );',r:'nothing',n:''},
    {s:'char *strerror( int errnum );',r:'text for an error code',n:'strerror( errno ), or strerror( ret ) for pthread_* return codes.'},
    {s:'void perror( const char *prefix );',r:'nothing',n:'Prints "prefix: <text for errno>" to stderr.'},
    {s:'unsigned int sleep( unsigned int seconds );',r:'0, or seconds left if interrupted',n:''},
    {s:'int usleep( useconds_t microseconds );',r:'0, or -1',n:'Microseconds: usleep( 1000 ) is 1 ms.'}],
 k:[['%d / %u','int / unsigned int',1],['%ld / %lu','long / unsigned long',1],['%zu / %zd','size_t / ssize_t',1],['%p','pointer (cast to void *)',1],['%s / %c','string / char',1],['%x / %f','hex / double',1],
    ['RAND_MAX','largest value rand() returns'],['EINTR','errno: a signal interrupted a blocking call'],['EAGAIN','errno: try again (non-blocking or trywait)']],
 code:R`#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main( void ) {
    const char *src = "ece252";
    char *copy = malloc( strlen( src ) + 1 );          /* +1 for the terminator */
    if ( copy == NULL ) { perror( "malloc" ); return 1; }
    strncpy( copy, src, strlen( src ) + 1 );

    int *nums = calloc( 4, sizeof( int ) );            /* zeroed */
    int *tmp = realloc( nums, 8 * sizeof( int ) );      /* temporary first */
    if ( tmp == NULL ) { free( nums ); free( copy ); return 1; }
    nums = tmp;

    char line[32];
    int n = snprintf( line, sizeof( line ), "%s has %zu chars", copy, strlen( copy ) );
    printf( "%s (%d)\n", line, n );
    if ( strncmp( copy, "ece", 3 ) == 0 ) puts( "starts with ece" );

    free( nums );
    free( copy );
    return 0;
}`, run:1,
 traps:['sizeof( pointer ) is 8, not the size of what it points to. Inside a function, an array parameter is a pointer.',
        'Returning the address of a local variable: it is gone when the function returns.',
        '#define is text substitution: #define TWICE(x) x * 2 then TWICE(2 + 3) is 2 + 3 * 2 = 8. Parenthesise.']},

{id:'files', name:'Files: descriptors and streams', grp:'green', lec:'L03, L24', link:'',
 inc:['fcntl.h','unistd.h','sys/stat.h','stdio.h'],
 flow:['open','read / write (loop)','close'],
 f:[{s:'int open( const char *path, int flags );',r:'fd, or -1',n:'Flags are OR-ed: O_WRONLY | O_CREAT | O_APPEND.'},
    {s:'int open( const char *path, int flags, mode_t mode );',r:'fd, or -1',n:'With O_CREAT you MUST pass a mode (0644, or S_IRUSR | S_IWUSR). The sheet only shows the 2-argument form.',x:1,sheet:false},
    {s:'ssize_t read( int fd, void *buf, size_t count );',r:'bytes read; 0 = end of file; -1 = error',n:'May read fewer than count. Does not NUL-terminate.'},
    {s:'ssize_t write( int fd, const void *buf, size_t count );',r:'bytes written, or -1',n:'May write fewer than count: loop.'},
    {s:'int close( int fd );',r:'0, or -1',n:''},
    {s:'off_t lseek( int fd, off_t offset, int whence );',r:'new offset, or -1',n:'SEEK_SET / SEEK_CUR / SEEK_END.'},
    {s:'int stat( const char *path, struct stat *buf );',r:'0, or -1',n:'buf.st_size is the file size (needed before mmap).'},
    {s:'int rename( const char *old, const char *new );',r:'0, or -1',n:'Atomic: usable as a lock.'},
    {s:'int remove( const char *path );',r:'0, or -1',n:''},
    {s:'int unlink( const char *path );',r:'0, or -1',n:'Deletes the name; data goes when the last fd closes.'},
    {s:'FILE *fopen( const char *path, const char *mode );',r:'FILE *, or NULL',n:'Modes below.'},
    {s:'int fclose( FILE *f );',r:'0, or EOF',n:''},
    {s:'size_t fread( void *ptr, size_t size, size_t nmemb, FILE *f );',r:'ITEMS read (not bytes)',n:''},
    {s:'size_t fwrite( const void *ptr, size_t size, size_t nmemb, FILE *f );',r:'ITEMS written',n:''},
    {s:'int fprintf( FILE *f, const char *fmt, ... );',r:'characters written',n:'fprintf( stderr, … ) for errors.'},
    {s:'int fscanf( FILE *f, const char *fmt, ... );',r:'items matched, or EOF',n:'Pass addresses: fscanf( f, "%d", &x ).'},
    {s:'int fseek( FILE *f, long offset, int origin );',r:'0, or -1',n:''},
    {s:'int fileno( FILE *f );',r:'the underlying fd',n:''},
    {s:'int fflush( FILE *f );',r:'0, or EOF',n:'fflush( stdout ) before fork, or buffered output prints twice.'}],
 k:[['O_RDONLY / O_WRONLY / O_RDWR','exactly one access mode (O_RDONLY is 0)'],['O_CREAT','create if missing (needs mode)'],['O_EXCL','with O_CREAT: fail if it exists (atomic lock file)'],['O_TRUNC','empty the file'],['O_APPEND','every write goes to the end'],['O_NONBLOCK','calls return -1 / EAGAIN instead of blocking'],
    ['S_IRUSR | S_IWUSR','0600: owner read + write'],['SEEK_SET / SEEK_CUR / SEEK_END','offset from start / current / end'],
    ['"r" / "r+"','read / read+write, file must exist',1],['"w" / "w+"','write / read+write, create or TRUNCATE',1],['"a" / "a+"','append / read+append, create if needed',1],['EOF','end of file from stdio']],
 code:R`#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <fcntl.h>
#include <unistd.h>
#include <sys/stat.h>

/* write ALL of buf: write() may stop early */
static int write_all( int fd, const char *buf, size_t len ) {
    size_t done = 0;
    while ( done < len ) {
        ssize_t n = write( fd, buf + done, len - done );
        if ( n == -1 ) { perror( "write" ); return -1; }
        done += n;
    }
    return 0;
}

int main( void ) {
    int out = open( "copy.txt", O_WRONLY | O_CREAT | O_TRUNC, 0644 );   /* mode! */
    if ( out == -1 ) { perror( "open" ); return 1; }
    write_all( out, "hello file\n", strlen( "hello file\n" ) );
    close( out );

    int in = open( "copy.txt", O_RDONLY );
    char buf[64];
    ssize_t n;
    while ( ( n = read( in, buf, sizeof( buf ) - 1 ) ) > 0 ) {   /* 0 = EOF */
        buf[n] = '\0';                                           /* read doesn't terminate */
        printf( "read %zd bytes: %s", n, buf );
    }
    close( in );

    FILE *f = fopen( "copy.txt", "a" );
    fprintf( f, "appended\n" );
    fclose( f );
    struct stat st;
    stat( "copy.txt", &st );
    printf( "size now %ld\n", (long) st.st_size );
    remove( "copy.txt" );
    return 0;
}`, run:1,
 traps:['open( path, O_CREAT ) without a mode gives the file random permissions.',
        'O_APPEND alone opens read-only (O_RDONLY is 0), so every write fails with EBADF.',
        'fopen mode "w" truncates an existing file to zero length.',
        'Checking read() for == 0 as an error: 0 is end of file, -1 is the error.']},

{id:'proc', name:'Processes: fork, exec, wait', grp:'red', lec:'L04, L05', link:'',
 inc:['unistd.h','sys/types.h','sys/wait.h','stdlib.h','errno.h'],
 flow:['fork','child: work or exec, then exit( code )','parent: waitpid','WIFEXITED → WEXITSTATUS'],
 f:[{s:'pid_t fork( void );',r:'0 in the child; child\'s pid in the parent; -1 on failure',n:'The child gets copies of memory (copy-on-write) and open fds.'},
    {s:'pid_t getpid( void );',r:'this process\'s pid',n:''},
    {s:'pid_t getppid( void );',r:'the parent\'s pid',n:'1 (or a subreaper) once the parent has died: an orphan.'},
    {s:'pid_t wait( int *status );',r:'pid of a reaped child, or -1 (no children: ECHILD)',n:'Blocks until any child ends.'},
    {s:'pid_t waitpid( pid_t pid, int *status, int options );',r:'pid reaped; 0 with WNOHANG if none ended; -1',n:'pid -1 = any child. options 0 = block.'},
    {s:'WIFEXITED( status )',r:'true if the child called exit / returned',n:'Check this before WEXITSTATUS.',m:1},
    {s:'WEXITSTATUS( status )',r:'the exit code (0–255)',n:'Takes the int, not a pointer.',m:1},
    {s:'WIFSIGNALED( status ) / WTERMSIG( status )',r:'killed by a signal / which one',n:'',m:1},
    {s:'int execlp( const char *file, const char *arg0, ... /*, (char *) NULL */ );',r:'only returns on failure (-1)',n:'arg0 repeats the program name; end the list with (char *) NULL.'},
    {s:'int execvp( const char *file, char *const argv[] );',r:'only returns on failure (-1)',n:'Same, with an argv array ending in NULL.'},
    {s:'void exit( int status );',r:'does not return',n:'Flushes stdio. In a child after a failed exec, _exit is safer.'},
    {s:'void _exit( int status );',r:'does not return',n:'Exits without flushing stdio buffers.'}],
 k:[['WNOHANG','waitpid option: don\'t block'],['EXIT_SUCCESS / EXIT_FAILURE','0 / 1'],['ECHILD','wait(): no children left']],
 code:R`#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <sys/wait.h>

#define NUM_CHILD 3

int main( void ) {
    pid_t cpids[NUM_CHILD];
    fflush( stdout );                       /* or buffered output is duplicated */
    for ( int i = 0; i < NUM_CHILD; i++ ) {
        pid_t pid = fork();
        if ( pid > 0 ) {                    /* parent */
            cpids[i] = pid;
        } else if ( pid == 0 ) {            /* child */
            if ( i == 0 ) {
                execlp( "echo", "echo", "child 0 became echo", (char *) NULL );
                perror( "execlp" );         /* only reached on failure */
                _exit( 127 );
            }
            exit( 10 + i );                 /* never fall through into the loop */
        } else {
            perror( "fork" );
            exit( 1 );
        }
    }
    for ( int i = 0; i < NUM_CHILD; i++ ) {
        int status;
        waitpid( cpids[i], &status, 0 );    /* reap: no zombies */
        if ( WIFEXITED( status ) )
            printf( "child %d exited with %d\n", i, WEXITSTATUS( status ) );
    }
    return 0;
}`, run:1,
 traps:['A child that falls back into the fork loop forks too: n iterations without break or exit make 2ⁿ processes.',
        'Parents that never wait leave zombies; parents that exit first leave orphans (adopted by init).',
        'Code after a successful exec never runs, so put the error handling right after it.',
        'Printing the raw status instead of WEXITSTATUS( status ) (it is shifted left by 8).']},

{id:'sig', name:'Signals', grp:'red', lec:'L06', link:'',
 inc:['signal.h','unistd.h'],
 flow:['write handler','signal( SIG, handler )','handler sets a flag','main loop checks the flag'],
 f:[{s:'void handler( int signo );',r:'(your function)',y:1,sheet:true,n:'Only async-signal-safe calls inside: set a volatile sig_atomic_t flag; no printf, malloc or locks.',x:1},
    {s:'sighandler_t signal( int signum, sighandler_t handler );',r:'previous handler, or SIG_ERR',n:'handler may be SIG_IGN or SIG_DFL.'},
    {s:'int kill( pid_t pid, int sig );',r:'0, or -1',n:'pid > 0: that process. 0: my process group. -1: everyone I may signal. sig 0: just check it exists.'},
    {s:'int raise( int sig );',r:'0, or non-zero',n:'Signal myself.'},
    {s:'int pause( void );',r:'-1 (EINTR) after a handler runs',n:'Sleeps until a signal arrives.'},
    {s:'int sigemptyset( sigset_t *set );',r:'0, or -1',n:'Always initialise a set first.'},
    {s:'int sigfillset( sigset_t *set );',r:'0, or -1',n:''},
    {s:'int sigaddset( sigset_t *set, int sig );',r:'0, or -1',n:''},
    {s:'int sigdelset( sigset_t *set, int sig );',r:'0, or -1',n:''},
    {s:'int sigismember( const sigset_t *set, int sig );',r:'1, 0, or -1',n:''},
    {s:'int sigprocmask( int how, const sigset_t *set, sigset_t *old );',r:'0, or -1',n:'Single-threaded programs only.'},
    {s:'int pthread_sigmask( int how, const sigset_t *set, sigset_t *old );',r:'0, or an error number',n:'Use in multithreaded programs.'},
    {s:'int sigaction( int sig, const struct sigaction *act, struct sigaction *old );',r:'0, or -1',n:'L06 calls it out of scope, but Fall 2024 Q6.2 asks you to read code that uses it: sa.sa_sigaction + SA_SIGINFO.'}],
 k:[['SIGINT','Ctrl-C'],['SIGTERM','default for the kill command; catchable'],['SIGKILL','cannot be caught, blocked or ignored'],['SIGSTOP / SIGCONT','pause (uncatchable) / resume'],['SIGCHLD','a child stopped or exited'],['SIGSEGV','invalid memory access'],['SIGUSR1 / SIGUSR2','yours to use'],['SIGALRM','alarm() expired'],['SIGHUP','terminal hung up'],
    ['SIG_BLOCK / SIG_UNBLOCK / SIG_SETMASK','how: add / remove / replace'],['SIG_IGN / SIG_DFL','ignore / default action'],['SIG_ERR','signal() failed'],['SA_SIGINFO','sigaction: use the 3-argument sa_sigaction handler']],
 code:R`#define _XOPEN_SOURCE 700
#include <stdio.h>
#include <signal.h>
#include <unistd.h>

volatile sig_atomic_t got_signal = 0;     /* the only safe thing to share */

void handle_it( int signo ) {
    got_signal = signo;                     /* no printf here */
}

int main( void ) {
    if ( signal( SIGUSR1, handle_it ) == SIG_ERR ) { perror( "signal" ); return 1; }

    sigset_t block, old;                    /* hold SIGINT off during a critical part */
    sigemptyset( &block );
    sigaddset( &block, SIGINT );
    sigprocmask( SIG_BLOCK, &block, &old );
    /* ... critical work: Ctrl-C waits until we unblock ... */
    sigprocmask( SIG_SETMASK, &old, NULL );

    kill( getpid(), SIGUSR1 );              /* same as raise( SIGUSR1 ) */
    while ( !got_signal ) pause();
    printf( "handled signal %d\n", (int) got_signal );
    return 0;
}`, run:1,
 traps:['printf, malloc or pthread_mutex_lock inside a handler can deadlock if the signal interrupts that same call in main.',
        'Ordinary signals don\'t queue: two SIGUSR1s before the handler runs may arrive as one.',
        'kill( pid, 0 ) sends nothing; it only checks whether the process exists and you may signal it.']},

{id:'mq', name:'System V message queues', grp:'red', lec:'L06', link:'',
 inc:['sys/types.h','sys/ipc.h','sys/msg.h'],
 flow:['msgget( key, IPC_CREAT | 0666 )','msgsnd','msgrcv','msgctl( id, IPC_RMID, NULL )'],
 f:[{s:'key_t ftok( const char *path, int proj );',r:'key, or -1',n:'Same path + proj gives the same key in unrelated processes. Or use IPC_PRIVATE before fork.'},
    {s:'int msgget( key_t key, int flags );',r:'queue id, or -1',n:'flags = IPC_CREAT | 0666 (permissions in the low bits).'},
    {s:'int msgsnd( int id, const void *msg, size_t size, int flags );',r:'0, or -1',n:'size EXCLUDES the long mtype. Blocks if the queue is full unless IPC_NOWAIT.'},
    {s:'ssize_t msgrcv( int id, void *msg, size_t size, long type, int flags );',r:'bytes of data received, or -1',n:'type 0: first message. type > 0: first of that type. type < 0: lowest type ≤ |type|.'},
    {s:'int msgctl( int id, int cmd, struct msqid_ds *buf );',r:'0, or -1',n:'msgctl( id, IPC_RMID, NULL ) deletes it immediately.'}],
 k:[['IPC_PRIVATE','key: a new queue only my children can find'],['IPC_CREAT','create if it doesn\'t exist'],['IPC_EXCL','with IPC_CREAT: fail if it exists'],['IPC_NOWAIT','don\'t block (ENOMSG / EAGAIN)'],['IPC_RMID','delete']],
 code:R`#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <sys/types.h>
#include <sys/ipc.h>
#include <sys/msg.h>
#include <sys/wait.h>

struct msg {
    long mtype;            /* MUST be first, and > 0 */
    int data;              /* anything after it */
};

int main( void ) {
    int qid = msgget( IPC_PRIVATE, IPC_CREAT | 0666 );
    if ( qid == -1 ) { perror( "msgget" ); return 1; }

    pid_t pid = fork();
    if ( pid == 0 ) {                                   /* child sends */
        struct msg m = { .mtype = 42, .data = 252 };
        msgsnd( qid, &m, sizeof( m ) - sizeof( long ), 0 );   /* size without mtype */
        exit( 0 );
    }
    struct msg m2;
    msgrcv( qid, &m2, sizeof( m2 ) - sizeof( long ), 42, 0 );  /* type 42 only */
    printf( "received %d\n", m2.data );
    waitpid( pid, NULL, 0 );
    msgctl( qid, IPC_RMID, NULL );                       /* or it outlives us */
    return 0;
}`, run:1,
 traps:['Passing sizeof( struct msg ) as the size: it must not count the long mtype.',
        'mtype 0 or negative makes msgsnd fail with EINVAL.',
        'Queues persist after the program exits until IPC_RMID (check with ipcs -q).']},

{id:'shm', name:'Pipes, shared memory, mmap', grp:'red', lec:'L09', link:'',
 inc:['unistd.h','sys/ipc.h','sys/shm.h','sys/mman.h','sys/stat.h'],
 flow:['shmget','shmat (before fork)','fork; both use it','shmdt in each','shmctl IPC_RMID once'],
 f:[{s:'int pipe( int fd[2] );',r:'0, or -1',n:'fd[0] is the READ end, fd[1] the WRITE end. One direction only.'},
    {s:'int shmget( key_t key, size_t size, int flags );',r:'segment id, or -1',n:'IPC_PRIVATE, size, IPC_CREAT | 0600.'},
    {s:'void *shmat( int id, const void *addr, int flags );',r:'address, or (void *) -1',n:'NULL, 0 for defaults. Failure is (void *) -1, NOT NULL.'},
    {s:'int shmdt( const void *addr );',r:'0, or -1',n:''},
    {s:'int shmctl( int id, int cmd, struct shmid_ds *buf );',r:'0, or -1',n:'IPC_RMID marks it for deletion; it goes after the last detach.'},
    {s:'void *mmap( void *addr, size_t len, int prot, int flags, int fd, off_t off );',r:'address, or MAP_FAILED',n:'addr NULL. A file: fd + MAP_SHARED. No file: MAP_SHARED | MAP_ANONYMOUS, fd -1.'},
    {s:'int msync( void *addr, size_t len, int flags );',r:'0, or -1',n:'MS_SYNC: write changes back to the file now.'},
    {s:'int munmap( void *addr, size_t len );',r:'0, or -1',n:''},
    {s:'int mprotect( void *addr, size_t len, int prot );',r:'0, or -1',n:''}],
 k:[['IPC_PRIVATE / IPC_CREAT / IPC_EXCL / IPC_RMID','as for message queues'],['PROT_READ / PROT_WRITE / PROT_EXEC / PROT_NONE','mmap / mprotect access'],['MAP_SHARED','changes visible to others and the file'],['MAP_PRIVATE','copy-on-write private copy'],['MAP_ANONYMOUS','no file: fd = -1'],['MAP_FAILED','mmap\'s error value'],['MS_SYNC','msync: block until written']],
 code:R`#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <semaphore.h>
#include <sys/ipc.h>
#include <sys/shm.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <sys/wait.h>

typedef struct { sem_t ready; char text[64]; } shared;   /* a real array, no pointers */

int main( void ) {
    /* 1. pipe: parent writes, child reads */
    int fd[2];
    pipe( fd );
    fflush( stdout );                            /* before EVERY fork, or children reprint it */
    if ( fork() == 0 ) {
        close( fd[1] );                          /* close the end you don't use */
        char buf[32] = { 0 };
        read( fd[0], buf, sizeof( buf ) - 1 );
        printf( "pipe: %s\n", buf );
        exit( 0 );
    }
    close( fd[0] );
    write( fd[1], "via pipe", 8 );
    close( fd[1] );                              /* reader sees EOF */
    wait( NULL );

    /* 2. System V shared memory + a process-shared semaphore inside it */
    int shmid = shmget( IPC_PRIVATE, sizeof( shared ), IPC_CREAT | 0600 );
    shared *s = shmat( shmid, NULL, 0 );
    if ( s == (void *) -1 ) { perror( "shmat" ); return 1; }
    sem_init( &s->ready, 1, 0 );                 /* pshared = 1 */
    fflush( stdout );
    if ( fork() == 0 ) {
        strcpy( s->text, "via shm" );
        sem_post( &s->ready );
        shmdt( s );
        exit( 0 );
    }
    sem_wait( &s->ready );
    printf( "shm: %s\n", s->text );
    wait( NULL );
    sem_destroy( &s->ready );                    /* destroy, detach, remove */
    shmdt( s );
    shmctl( shmid, IPC_RMID, NULL );

    /* 3. anonymous shared mmap: inherited across fork */
    int *counter = mmap( NULL, sizeof( int ), PROT_READ | PROT_WRITE,
                         MAP_SHARED | MAP_ANONYMOUS, -1, 0 );
    if ( counter == MAP_FAILED ) { perror( "mmap" ); return 1; }
    *counter = 0;
    fflush( stdout );
    if ( fork() == 0 ) { *counter = 252; exit( 0 ); }
    wait( NULL );
    printf( "mmap: %d\n", *counter );
    munmap( counter, sizeof( int ) );
    return 0;
}`, run:1,
 traps:['Not closing the pipe\'s write end in the reader: read() never returns 0, so the reader blocks forever.',
        'Testing shmat() == NULL. Failure is (void *) -1.',
        'Storing pointers inside shared memory: another process may map it at a different address. Use arrays and offsets.',
        'Forgetting IPC_RMID: the segment survives the program (ipcs -m).',
        'printf, then fork, then exit in the child: the child inherits the unflushed output and prints it a second time. fflush( stdout ) before fork.']},

{id:'sock', name:'Sockets', grp:'red', lec:'L07, L08', link:'',
 inc:['sys/types.h','sys/socket.h','netdb.h','arpa/inet.h','netinet/in.h','unistd.h'],
 flow:['getaddrinfo','socket','server: bind → listen → accept (new fd) | client: connect','send / recv (loop)','close; freeaddrinfo'],
 f:[{s:'int getaddrinfo( const char *node, const char *service, const struct addrinfo *hints, struct addrinfo **res );',r:'0, or an error code (NOT -1 / errno)',n:'service is a STRING port: "2520". node NULL + AI_PASSIVE = my address.'},
    {s:'const char *gai_strerror( int errcode );',r:'text for a getaddrinfo error',n:''},
    {s:'void freeaddrinfo( struct addrinfo *res );',r:'nothing',n:'Frees the whole list getaddrinfo allocated.'},
    {s:'int socket( int domain, int type, int protocol );',r:'fd, or -1',n:'socket( res->ai_family, res->ai_socktype, res->ai_protocol ).'},
    {s:'int bind( int fd, const struct sockaddr *addr, socklen_t len );',r:'0, or -1',n:'Server: claim the port.'},
    {s:'int listen( int fd, int backlog );',r:'0, or -1',n:''},
    {s:'int accept( int fd, struct sockaddr *addr, socklen_t *len );',r:'a NEW fd for this client, or -1',n:'NULL, NULL if you don\'t need the client address. Keep accepting on the old fd.'},
    {s:'int connect( int fd, const struct sockaddr *addr, socklen_t len );',r:'0, or -1',n:'Client.'},
    {s:'ssize_t send( int fd, const void *buf, size_t len, int flags );',r:'bytes sent (may be fewer), or -1',n:'Loop until all is sent.'},
    {s:'ssize_t recv( int fd, void *buf, size_t len, int flags );',r:'bytes; 0 = peer closed; -1',n:'MSG_WAITALL waits for all len bytes.'},
    {s:'ssize_t sendto( int fd, const void *buf, size_t len, int flags, const struct sockaddr *to, socklen_t tolen );',r:'bytes, or -1',n:'UDP.'},
    {s:'ssize_t recvfrom( int fd, void *buf, size_t len, int flags, struct sockaddr *from, socklen_t *fromlen );',r:'bytes, or -1',n:'UDP.'},
    {s:'int setsockopt( int fd, int level, int opt, const void *val, socklen_t len );',r:'0, or -1',n:'SOL_SOCKET, SO_REUSEADDR: rebind a port right after a restart.'},
    {s:'uint32_t htonl( uint32_t x ); uint16_t htons( uint16_t x );',r:'network byte order (big-endian)',n:'Before sending; ports go through htons.',m:1},
    {s:'uint32_t ntohl( uint32_t x ); uint16_t ntohs( uint16_t x );',r:'host byte order',n:'After receiving.',m:1}],
 k:[['AF_INET / AF_INET6 / AF_UNSPEC','IPv4 / IPv6 / either'],['SOCK_STREAM','TCP: a byte stream, no message boundaries'],['SOCK_DGRAM','UDP: separate datagrams'],['AI_PASSIVE','hints: fill in my own address (servers)'],['INADDR_ANY','any local address (sockaddr_in)'],['MSG_WAITALL','recv: wait for the full length'],['SOL_SOCKET / SO_REUSEADDR','socket option to reuse a port']],
 code:R`#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <unistd.h>
#include <netdb.h>
#include <arpa/inet.h>
#include <sys/socket.h>
#include <sys/wait.h>

#define PORT "25252"

int main( void ) {
    struct addrinfo hints, *res;
    memset( &hints, 0, sizeof( hints ) );
    hints.ai_family = AF_INET;
    hints.ai_socktype = SOCK_STREAM;
    hints.ai_flags = AI_PASSIVE;                       /* server: my address */
    int err = getaddrinfo( NULL, PORT, &hints, &res );
    if ( err != 0 ) { fprintf( stderr, "%s\n", gai_strerror( err ) ); return 1; }

    int server = socket( res->ai_family, res->ai_socktype, res->ai_protocol );
    int yes = 1;
    setsockopt( server, SOL_SOCKET, SO_REUSEADDR, &yes, sizeof( yes ) );
    bind( server, res->ai_addr, res->ai_addrlen );
    listen( server, 10 );
    freeaddrinfo( res );

    if ( fork() == 0 ) {                               /* client */
        struct addrinfo *r;
        hints.ai_flags = 0;
        getaddrinfo( "localhost", PORT, &hints, &r );
        int c = socket( r->ai_family, r->ai_socktype, r->ai_protocol );
        connect( c, r->ai_addr, r->ai_addrlen );
        freeaddrinfo( r );
        uint32_t x = htonl( 252 );                     /* network order */
        send( c, &x, sizeof( x ), 0 );
        recv( c, &x, sizeof( x ), MSG_WAITALL );
        printf( "client got %u\n", ntohl( x ) );
        close( c );
        exit( 0 );
    }

    int client = accept( server, NULL, NULL );         /* NEW fd per client */
    uint32_t v;
    if ( recv( client, &v, sizeof( v ), MSG_WAITALL ) == sizeof( v ) ) {
        v = htonl( ntohl( v ) * 2 );
        send( client, &v, sizeof( v ), 0 );
    }
    close( client );
    wait( NULL );
    close( server );
    return 0;
}`, run:1,
 traps:['Checking getaddrinfo() for -1 and using perror: it returns its own error codes (gai_strerror).',
        'Passing the port as an int: service is a string.',
        'One send of N bytes can arrive as several recvs, and vice versa (TCP has no message boundaries). Loop, or use MSG_WAITALL.',
        'Forgetting htons / htonl: the bytes arrive reversed on the other side.',
        'recv() doesn\'t NUL-terminate text.']},

{id:'curl', name:'libcurl: easy and multi', grp:'green', lec:'L08, L27', link:'-lcurl',
 inc:['curl/curl.h'],
 flow:['curl_global_init (once)','easy_init + setopt per URL','perform  |  multi: add_handle → perform → wait/perform loop → info_read','check CURLE_OK, read results','cleanup in reverse'],
 f:[{s:'CURLcode curl_global_init( long flags );',r:'CURLE_OK, or an error',n:'Once per program, before any handle: CURL_GLOBAL_DEFAULT.'},
    {s:'CURL *curl_easy_init( void );',r:'handle, or NULL',n:'One handle per concurrent transfer.'},
    {s:'CURLcode curl_easy_setopt( CURL *h, CURLoption opt, parameter );',r:'CURLE_OK, or an error',n:'Options below. Long options take 1L, not 1.'},
    {s:'CURLcode curl_easy_perform( CURL *h );',r:'CURLE_OK on success',n:'Blocks until done. CURLE_OK says nothing about the HTTP status.'},
    {s:'CURLcode curl_easy_getinfo( CURL *h, CURLINFO info, ... );',r:'CURLE_OK',n:'CURLINFO_RESPONSE_CODE takes a long *. CURLINFO_PRIVATE takes a char **.'},
    {s:'const char *curl_easy_strerror( CURLcode code );',r:'text for the error',n:''},
    {s:'void curl_easy_cleanup( CURL *h );',r:'nothing',n:''},
    {s:'void curl_global_cleanup( void );',r:'nothing',n:'Last.'},
    {s:'size_t write_cb( char *ptr, size_t size, size_t nmemb, void *userdata );',r:'MUST return size * nmemb',y:1,sheet:true,n:'Called many times per transfer. Data is not NUL-terminated. Any other return aborts.',x:1},
    {s:'CURLM *curl_multi_init( void );',r:'multi handle, or NULL',n:''},
    {s:'CURLMcode curl_multi_add_handle( CURLM *m, CURL *h );',r:'CURLM_OK',n:''},
    {s:'CURLMcode curl_multi_perform( CURLM *m, int *running );',r:'CURLM_OK',n:'Does what it can without blocking; sets *running.'},
    {s:'CURLMcode curl_multi_wait( CURLM *m, struct curl_waitfd extra[], unsigned int n_extra, int timeout_ms, int *numfds );',r:'CURLM_OK',n:'Sleeps until there is activity or the timeout. NULL, 0 for no extra fds.'},
    {s:'CURLMsg *curl_multi_info_read( CURLM *m, int *msgs_left );',r:'next message, or NULL',n:'msg->msg == CURLMSG_DONE, then msg->data.result and msg->easy_handle.'},
    {s:'CURLMcode curl_multi_remove_handle( CURLM *m, CURL *h );',r:'CURLM_OK',n:'Remove, then curl_easy_cleanup the easy handle.'},
    {s:'CURLMcode curl_multi_cleanup( CURLM *m );',r:'CURLM_OK',n:'After every easy handle is removed and cleaned up.'},
    {s:'CURLMcode curl_multi_fdset( CURLM *m, fd_set *r, fd_set *w, fd_set *e, int *max_fd );',r:'CURLM_OK',n:'For driving curl with your own select().'},
    {s:'CURLMcode curl_multi_timeout( CURLM *m, long *timeout_ms );',r:'CURLM_OK',n:''}],
 k:[['CURL_GLOBAL_DEFAULT','curl_global_init flags'],['CURLOPT_URL','char * URL'],['CURLOPT_WRITEFUNCTION / CURLOPT_WRITEDATA','callback / its last argument'],['CURLOPT_HEADERFUNCTION / CURLOPT_HEADERDATA','header callback / its argument (labs)'],['CURLOPT_READFUNCTION / CURLOPT_READDATA','upload callback / its argument'],['CURLOPT_PRIVATE','store a pointer on the handle'],['CURLOPT_POST / CURLOPT_PUT / CURLOPT_HTTPGET','request method, value 1L'],['CURLOPT_HEADER / CURLOPT_VERBOSE','include headers in body / debug output, 1L'],['CURLOPT_USERAGENT','some servers require one'],
    ['CURLINFO_RESPONSE_CODE','HTTP status, into a long'],['CURLINFO_PRIVATE','read back CURLOPT_PRIVATE'],['CURLE_OK','easy success'],['CURLM_OK','multi success'],['CURLMSG_DONE','info_read: this transfer finished']],
 code:R`#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <curl/curl.h>

typedef struct { char *buf; size_t size; } RECV_BUF;

size_t write_cb( char *ptr, size_t size, size_t nmemb, void *userdata ) {
    size_t realsize = size * nmemb;
    RECV_BUF *p = userdata;
    char *q = realloc( p->buf, p->size + realsize + 1 );
    if ( q == NULL ) return 0;                       /* aborts the transfer */
    p->buf = q;
    memcpy( p->buf + p->size, ptr, realsize );       /* APPEND */
    p->size += realsize;
    p->buf[p->size] = '\0';
    return realsize;                                 /* must be size * nmemb */
}

static CURL *make_handle( const char *url, RECV_BUF *rb ) {
    CURL *h = curl_easy_init();
    curl_easy_setopt( h, CURLOPT_URL, url );
    curl_easy_setopt( h, CURLOPT_WRITEFUNCTION, write_cb );
    curl_easy_setopt( h, CURLOPT_WRITEDATA, rb );
    curl_easy_setopt( h, CURLOPT_PRIVATE, rb );
    return h;
}

int main( int argc, char **argv ) {
    curl_global_init( CURL_GLOBAL_DEFAULT );

    /* easy: one blocking transfer */
    RECV_BUF one = { NULL, 0 };
    CURL *h = make_handle( argc > 1 ? argv[1] : "file:///etc/hostname", &one );
    CURLcode res = curl_easy_perform( h );
    if ( res != CURLE_OK ) fprintf( stderr, "%s\n", curl_easy_strerror( res ) );
    else printf( "easy: %zu bytes\n", one.size );
    curl_easy_cleanup( h );
    free( one.buf );

    /* multi: several at once */
    CURLM *cm = curl_multi_init();
    RECV_BUF bufs[2] = { { NULL, 0 }, { NULL, 0 } };
    const char *urls[2] = { "file:///etc/hostname", "file:///etc/passwd" };
    for ( int i = 0; i < 2; i++ ) curl_multi_add_handle( cm, make_handle( urls[i], &bufs[i] ) );

    int running = 0;
    curl_multi_perform( cm, &running );
    do {
        int numfds = 0;
        curl_multi_wait( cm, NULL, 0, 30000, &numfds );
        curl_multi_perform( cm, &running );
    } while ( running );

    CURLMsg *msg;
    int left = 0;
    while ( ( msg = curl_multi_info_read( cm, &left ) ) ) {
        if ( msg->msg != CURLMSG_DONE ) continue;
        CURL *eh = msg->easy_handle;
        char *priv = NULL;
        curl_easy_getinfo( eh, CURLINFO_PRIVATE, &priv );
        RECV_BUF *rb = (RECV_BUF *) priv;
        if ( msg->data.result == CURLE_OK ) printf( "multi: %zu bytes\n", rb->size );
        curl_multi_remove_handle( cm, eh );          /* every handle, success or not */
        curl_easy_cleanup( eh );
        free( rb->buf );
    }
    curl_multi_cleanup( cm );
    curl_global_cleanup();
    return 0;
}`, run:1,
 traps:['Callback overwrites instead of appending (memcpy to the start every time).',
        'Returning anything other than size * nmemb from the callback (for example 0, or bytes "used").',
        'Calling curl_multi_perform once with no wait/perform loop: nothing finishes.',
        'Reusing one easy handle for several URLs in a multi handle.',
        'Passing an int to CURLINFO_RESPONSE_CODE: curl writes a long.']},

{id:'thr', name:'pthreads: create, join, cancel', grp:'blue', lec:'L10, L11', link:'-pthread',
 inc:['pthread.h'],
 flow:['pthread_create( &t, NULL, fn, arg )','thread returns heap result','pthread_join( t, &ret )','free( ret )'],
 f:[{s:'int pthread_create( pthread_t *t, const pthread_attr_t *attr, void *(*fn)( void * ), void *arg );',r:'0, or an error number',n:'pthread_* return the error; they don\'t set errno. Give each thread its own arg.'},
    {s:'int pthread_join( pthread_t t, void **ret );',r:'0, or an error number',n:'Join each joinable thread exactly once. ret may be NULL.'},
    {s:'int pthread_detach( pthread_t t );',r:'0, or an error number',n:'Never join it afterwards. pthread_detach( pthread_self() ) from inside.'},
    {s:'void pthread_exit( void *value );',r:'does not return',n:'In main: wait for other threads instead of exiting the process.'},
    {s:'pthread_t pthread_self( void );',r:'my thread id',n:''},
    {s:'int pthread_attr_init( pthread_attr_t *a );',r:'0',n:''},
    {s:'int pthread_attr_setdetachstate( pthread_attr_t *a, int state );',r:'0',n:'PTHREAD_CREATE_DETACHED to create it already detached.'},
    {s:'int pthread_attr_destroy( pthread_attr_t *a );',r:'0',n:''},
    {s:'int pthread_cancel( pthread_t t );',r:'0, or an error number',n:'A request: with deferred cancellation it takes effect at a cancellation point.'},
    {s:'void pthread_testcancel( void );',r:'returns only if not cancelled',n:'A cancellation point you add inside long loops.'},
    {s:'int pthread_setcanceltype( int type, int *old );',r:'0',n:'PTHREAD_CANCEL_DEFERRED (default) or PTHREAD_CANCEL_ASYNCHRONOUS.'},
    {s:'int pthread_setcancelstate( int state, int *old );',r:'0',n:'PTHREAD_CANCEL_ENABLE / PTHREAD_CANCEL_DISABLE.'},
    {s:'void pthread_cleanup_push( void (*fn)( void * ), void *arg );',r:'(macro)',n:'Runs fn( arg ) if cancelled or on pthread_exit.',m:1},
    {s:'void pthread_cleanup_pop( int execute );',r:'(macro)',n:'Must pair with push at the SAME brace level. Non-zero runs the handler now.',m:1}],
 k:[['PTHREAD_CANCELED','what join returns for a cancelled thread'],['PTHREAD_CANCEL_DEFERRED / PTHREAD_CANCEL_ASYNCHRONOUS','cancel type'],['PTHREAD_CANCEL_ENABLE / PTHREAD_CANCEL_DISABLE','cancel state'],['PTHREAD_CREATE_DETACHED / PTHREAD_CREATE_JOINABLE','attribute detach state']],
 code:R`#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <pthread.h>

#define NUM_THREADS 4

struct args { int id; };
struct result { int square; };

void *work( void *arg ) {
    struct args *in = arg;
    struct result *out = malloc( sizeof( struct result ) );   /* heap, not a local */
    out->square = in->id * in->id;
    return out;
}

void unlock_note( void *arg ) { printf( "cleanup ran: %s\n", (char *) arg ); }

void *spinner( void *arg ) {
    pthread_cleanup_push( unlock_note, "spinner cancelled" );
    while ( 1 ) {
        pthread_testcancel();                  /* deferred cancellation point */
        usleep( 1000 );
    }
    pthread_cleanup_pop( 0 );                  /* same level as the push */
    return NULL;
}

int main( void ) {
    pthread_t t[NUM_THREADS];
    struct args in[NUM_THREADS];               /* one slot per thread: never &i */
    for ( int i = 0; i < NUM_THREADS; i++ ) {
        in[i].id = i;
        int err = pthread_create( &t[i], NULL, work, &in[i] );
        if ( err != 0 ) { fprintf( stderr, "create: error %d\n", err ); return 1; }
    }
    for ( int i = 0; i < NUM_THREADS; i++ ) {
        struct result *r;
        pthread_join( t[i], (void **) &r );
        printf( "thread %d -> %d\n", i, r->square );
        free( r );
    }

    pthread_t s;
    pthread_create( &s, NULL, spinner, NULL );
    usleep( 5000 );
    pthread_cancel( s );
    void *ret;
    pthread_join( s, &ret );
    printf( "spinner %s\n", ret == PTHREAD_CANCELED ? "was cancelled" : "returned" );
    return 0;
}`, run:1,
 traps:['Passing &i from a loop: every thread sees the same, still-changing variable.',
        'Returning the address of a local variable from the thread function.',
        'Checking pthread_create( … ) == -1. Success is 0; failure is a positive error number.',
        'Joining a detached thread, or joining the same thread twice: undefined.',
        'main returning while threads run ends the whole process.']},

{id:'lock', name:'Mutexes, read-write locks, condition variables', grp:'blue', lec:'L15, L16, L21', link:'-pthread',
 inc:['pthread.h','errno.h'],
 flow:['lock','while ( !condition ) cond_wait','change shared state','signal / broadcast','unlock'],
 f:[{s:'int pthread_mutex_init( pthread_mutex_t *m, const pthread_mutexattr_t *attr );',r:'0',n:'attr NULL. Or: pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;'},
    {s:'int pthread_mutex_lock( pthread_mutex_t *m );',r:'0',n:'Blocks.'},
    {s:'int pthread_mutex_trylock( pthread_mutex_t *m );',r:'0 if acquired, EBUSY if not',n:'0 means you HAVE the lock.'},
    {s:'int pthread_mutex_unlock( pthread_mutex_t *m );',r:'0',n:'Only the owner may unlock.'},
    {s:'int pthread_mutex_destroy( pthread_mutex_t *m );',r:'0, or EBUSY',n:'Destroying a locked mutex is undefined.'},
    {s:'int pthread_rwlock_init( pthread_rwlock_t *l, const pthread_rwlockattr_t *attr );',r:'0',n:'Or PTHREAD_RWLOCK_INITIALIZER.'},
    {s:'int pthread_rwlock_rdlock( pthread_rwlock_t *l );',r:'0',n:'Many readers at once.'},
    {s:'int pthread_rwlock_wrlock( pthread_rwlock_t *l );',r:'0',n:'One writer, no readers.'},
    {s:'int pthread_rwlock_tryrdlock( pthread_rwlock_t *l );',r:'0, or EBUSY',n:''},
    {s:'int pthread_rwlock_trywrlock( pthread_rwlock_t *l );',r:'0, or EBUSY',n:''},
    {s:'int pthread_rwlock_unlock( pthread_rwlock_t *l );',r:'0',n:'One unlock for both kinds. Reader or writer priority is implementation-defined.'},
    {s:'int pthread_rwlock_destroy( pthread_rwlock_t *l );',r:'0',n:''},
    {s:'int pthread_cond_init( pthread_cond_t *c, const pthread_condattr_t *attr );',r:'0',n:'Or PTHREAD_COND_INITIALIZER.'},
    {s:'int pthread_cond_wait( pthread_cond_t *c, pthread_mutex_t *m );',r:'0',n:'Call with m LOCKED. Unlocks while asleep, relocks before returning. Always in a while loop.'},
    {s:'int pthread_cond_signal( pthread_cond_t *c );',r:'0',n:'Wakes at least one waiter. Lost if nobody waits.'},
    {s:'int pthread_cond_broadcast( pthread_cond_t *c );',r:'0',n:'Wakes all. Use it when waiters wait for different things.'},
    {s:'int pthread_cond_destroy( pthread_cond_t *c );',r:'0',n:''}],
 k:[['PTHREAD_MUTEX_INITIALIZER','static init, no destroy needed',1],['PTHREAD_RWLOCK_INITIALIZER','static init',1],['PTHREAD_COND_INITIALIZER','static init',1],['EBUSY','trylock: someone else holds it']],
 code:R`#include <stdio.h>
#include <pthread.h>

#define N 4
int buffer[N], count = 0, in = 0, out = 0;
pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;
pthread_cond_t changed = PTHREAD_COND_INITIALIZER;   /* one cv for both conditions */
pthread_rwlock_t table = PTHREAD_RWLOCK_INITIALIZER;
int total = 0;

void put( int v ) {
    pthread_mutex_lock( &m );
    while ( count == N ) pthread_cond_wait( &changed, &m );   /* while, not if */
    buffer[in] = v; in = ( in + 1 ) % N; count++;
    pthread_cond_broadcast( &changed );     /* broadcast: shared cv */
    pthread_mutex_unlock( &m );
}

int get( void ) {
    pthread_mutex_lock( &m );
    while ( count == 0 ) pthread_cond_wait( &changed, &m );
    int v = buffer[out]; out = ( out + 1 ) % N; count--;
    pthread_cond_broadcast( &changed );
    pthread_mutex_unlock( &m );
    return v;
}

void *producer( void *a ) { for ( int i = 1; i <= 100; i++ ) put( i ); return NULL; }
void *consumer( void *a ) {
    for ( int i = 0; i < 100; i++ ) {
        int v = get();
        pthread_rwlock_wrlock( &table );   /* writer */
        total += v;
        pthread_rwlock_unlock( &table );
    }
    return NULL;
}

int main( void ) {
    pthread_t p, c;
    pthread_create( &p, NULL, producer, NULL );
    pthread_create( &c, NULL, consumer, NULL );
    pthread_join( p, NULL );
    pthread_join( c, NULL );
    if ( pthread_mutex_trylock( &m ) == 0 ) {          /* 0 = acquired */
        pthread_rwlock_rdlock( &table );               /* reader */
        printf( "total %d (expect 5050)\n", total );
        pthread_rwlock_unlock( &table );
        pthread_mutex_unlock( &m );
    }
    return 0;
}`, run:1,
 traps:['if instead of while around pthread_cond_wait: spurious wakeups, or another thread got there first.',
        'Calling pthread_cond_wait without holding the mutex.',
        'signal with one condition variable shared by two kinds of waiters can wake the wrong kind: use broadcast.',
        'trylock: 0 means success. if ( trylock( &m ) ) runs the "got it" branch on failure.']},

{id:'sem', name:'Semaphores', grp:'blue', lec:'L13–L15', link:'-pthread',
 inc:['semaphore.h','errno.h'],
 flow:['sem_init( &s, pshared, value )','sem_wait (P: decrement, block if 0)','sem_post (V: increment, wake one)','sem_destroy'],
 f:[{s:'int sem_init( sem_t *s, int pshared, unsigned int value );',r:'0, or -1 (errno)',n:'pshared 0: threads of one process. Non-zero: processes, and the sem_t must live in shared memory.'},
    {s:'int sem_wait( sem_t *s );',r:'0, or -1 (EINTR if a signal interrupted it)',n:''},
    {s:'int sem_trywait( sem_t *s );',r:'0 if decremented; -1 with errno EAGAIN if it would block',n:'Exam pseudocode "trywait returns true" is sem_trywait(…) == 0.'},
    {s:'int sem_post( sem_t *s );',r:'0, or -1',n:'Any thread may post, including one that never waited.'},
    {s:'int sem_getvalue( sem_t *s, int *val );',r:'0, or -1',n:'Already stale when you read it: never base logic on it.'},
    {s:'int sem_destroy( sem_t *s );',r:'0, or -1',n:'Before detaching or freeing the memory it lives in.'}],
 k:[['EAGAIN','sem_trywait: it would have blocked'],['EINTR','sem_wait interrupted by a signal']],
 code:R`#include <stdio.h>
#include <pthread.h>
#include <semaphore.h>

sem_t ready;      /* signalling: init 0 */
sem_t mutex;      /* mutual exclusion: init 1 */
sem_t slots;      /* multiplex: init 2 */
int shared = 0;

void *worker( void *arg ) {
    sem_wait( &slots );                 /* at most 2 inside at once */
    sem_wait( &mutex );
    shared++;
    sem_post( &mutex );
    sem_post( &slots );
    sem_post( &ready );                 /* tell main one more is done */
    return NULL;
}

int main( void ) {
    sem_init( &ready, 0, 0 );           /* pshared 0: threads */
    sem_init( &mutex, 0, 1 );
    sem_init( &slots, 0, 2 );
    pthread_t t[5];
    for ( int i = 0; i < 5; i++ ) pthread_create( &t[i], NULL, worker, NULL );
    for ( int i = 0; i < 5; i++ ) sem_wait( &ready );     /* wait for all 5 */
    if ( sem_trywait( &ready ) == -1 ) printf( "nothing left to take (EAGAIN)\n" );
    printf( "shared = %d\n", shared );
    for ( int i = 0; i < 5; i++ ) pthread_join( t[i], NULL );
    sem_destroy( &ready ); sem_destroy( &mutex ); sem_destroy( &slots );
    return 0;
}`, run:1,
 traps:['Waiting on a semaphore while holding the mutex (wait(mutex) then wait(items)) deadlocks when the buffer is empty.',
        'pshared = 1 with the sem_t in ordinary (non-shared) memory: each process gets its own copy, so nothing is synchronised.',
        'Expecting sem_trywait to return true/false: it returns 0 or -1.']},

{id:'atomic', name:'Atomic builtins (__sync)', grp:'blue', lec:'L21', link:'',
 inc:[],
 flow:['shared int','__sync_fetch_and_add( &x, 1 )','no lock needed for that one operation'],
 f:[{s:'type __sync_fetch_and_add( type *p, type v );',r:'the OLD value',n:'Also _sub, _or, _and, _xor, _nand.',m:1},
    {s:'type __sync_add_and_fetch( type *p, type v );',r:'the NEW value',n:'Also sub_, or_, and_, xor_, nand_.',m:1},
    {s:'bool __sync_bool_compare_and_swap( type *p, type oldval, type newval );',r:'true if it swapped',n:'Writes newval only if *p == oldval.',m:1},
    {s:'type __sync_val_compare_and_swap( type *p, type oldval, type newval );',r:'the value *p had before',n:'',m:1},
    {s:'type __sync_lock_test_and_set( type *p, type v );',r:'the old value',n:'Spinlock: while ( __sync_lock_test_and_set( &lock, 1 ) ); … lock = 0.',m:1}],
 k:[],
 code:R`#include <stdio.h>
#include <pthread.h>

int counter = 0;
int lock = 0;

void *work( void *arg ) {
    for ( int i = 0; i < 100000; i++ ) {
        __sync_fetch_and_add( &counter, 1 );       /* atomic counter++ */
    }
    while ( __sync_lock_test_and_set( &lock, 1 ) ) { }   /* spin until old value was 0 */
    /* tiny critical section */
    __sync_lock_release( &lock );
    return NULL;
}

int main( void ) {
    pthread_t t[4];
    for ( int i = 0; i < 4; i++ ) pthread_create( &t[i], NULL, work, NULL );
    for ( int i = 0; i < 4; i++ ) pthread_join( t[i], NULL );
    int old = __sync_val_compare_and_swap( &counter, 400000, 0 );
    printf( "counter was %d, now %d\n", old, counter );
    return 0;
}`, run:1,
 traps:['Mixing up the two families: fetch_and_add returns the value BEFORE, add_and_fetch the value AFTER.',
        'Each builtin is atomic on its own; two in a row are not one atomic step.']},

{id:'flock', name:'File locks, lock files, inotify', grp:'green', lec:'L24, L25', link:'',
 inc:['fcntl.h','sys/file.h','unistd.h','sys/inotify.h','errno.h','limits.h'],
 flow:['open the file','lock (flock / fcntl / lockf)','read or modify','unlock (or close)'],
 f:[{s:'int flock( int fd, int operation );',r:'0, or -1 (EWOULDBLOCK with LOCK_NB)',n:'Whole file. LOCK_SH, LOCK_EX, LOCK_UN; | LOCK_NB to not block.'},
    {s:'int fcntl( int fd, int cmd, struct flock *lock );',r:'0, or -1',n:'Byte ranges. F_SETLK tries, F_SETLKW waits, F_GETLK only reports (and overwrites the struct).'},
    {s:'int fcntl( int fd, int cmd, long arg );',r:'0, or -1',n:'fcntl( fd, F_SETFL, O_NONBLOCK ) makes reads non-blocking.',x:1,sheet:false},
    {s:'int lockf( int fd, int cmd, off_t len );',r:'0, or -1',n:'F_LOCK, F_TLOCK (try), F_ULOCK, F_TEST. len 0 = to end of file, from the current position.'},
    {s:'struct flock { short l_type; short l_whence; off_t l_start; off_t l_len; pid_t l_pid; };',r:'',n:'l_len 0 = to end of file, including future growth.',x:1},
    {s:'int inotify_init( void );',r:'fd, or -1',n:''},
    {s:'int inotify_add_watch( int fd, const char *path, uint32_t mask );',r:'watch descriptor, or -1',n:'Add the watch BEFORE checking the condition, or you can miss the event.'},
    {s:'int inotify_rm_watch( int fd, int wd );',r:'0, or -1',n:'fd is the inotify fd, not the watched file.'},
    {s:'ssize_t read( int inotify_fd, void *buf, size_t len );',r:'bytes of struct inotify_event records',n:'Blocks until an event. Buffer: sizeof( struct inotify_event ) + NAME_MAX + 1.',x:1}],
 k:[['LOCK_SH / LOCK_EX / LOCK_UN / LOCK_NB','flock: shared / exclusive / unlock / don\'t block'],['F_RDLCK / F_WRLCK / F_UNLCK','struct flock l_type'],['F_SETLK / F_SETLKW / F_GETLK','fcntl: try / wait / query'],['F_LOCK / F_TLOCK / F_ULOCK / F_TEST','lockf commands'],['F_SETFL','fcntl: set file status flags'],['EWOULDBLOCK','non-blocking lock attempt failed'],
    ['IN_CREATE / IN_DELETE / IN_MODIFY','inotify: in a watched directory'],['IN_DELETE_SELF','the watched file itself was deleted'],['IN_CLOSE_WRITE / IN_OPEN / IN_ACCESS','more inotify events'],['IN_ALL_EVENTS','every event'],['NAME_MAX','longest file name (limits.h)']],
 code:R`#define _GNU_SOURCE
#include <stdio.h>
#include <string.h>
#include <limits.h>
#include <fcntl.h>
#include <unistd.h>
#include <sys/file.h>
#include <sys/inotify.h>

int main( void ) {
    int fd = open( "data.txt", O_RDWR | O_CREAT, 0644 );

    struct flock fl;                               /* fcntl: write-lock the whole file */
    memset( &fl, 0, sizeof( fl ) );
    fl.l_type = F_WRLCK;
    fl.l_whence = SEEK_SET;
    fl.l_start = 0;
    fl.l_len = 0;                                  /* 0 = to end of file */
    if ( fcntl( fd, F_SETLKW, &fl ) == -1 ) { perror( "fcntl" ); return 1; }
    write( fd, "locked write\n", 13 );
    fl.l_type = F_UNLCK;
    fcntl( fd, F_SETLK, &fl );

    if ( flock( fd, LOCK_EX | LOCK_NB ) == 0 ) {   /* flock: whole file, don't block */
        printf( "flock acquired\n" );
        flock( fd, LOCK_UN );
    }

    int lock = open( "app.lock", O_CREAT | O_EXCL | O_WRONLY, 0644 );   /* atomic */
    printf( "lock file %s\n", lock == -1 ? "already exists" : "created: we hold it" );

    int in = inotify_init();                       /* watch BEFORE deleting */
    int wd = inotify_add_watch( in, "app.lock", IN_DELETE_SELF );
    if ( lock != -1 ) close( lock );               /* close first: an open file isn't deleted yet */
    unlink( "app.lock" );                          /* "release" the lock */
    char buf[sizeof( struct inotify_event ) + NAME_MAX + 1];
    ssize_t n = read( in, buf, sizeof( buf ) );   /* blocks until an event */
    struct inotify_event *ev = (struct inotify_event *) buf;
    if ( n > 0 && ( ev->mask & IN_DELETE_SELF ) ) printf( "saw the lock file go\n" );
    inotify_rm_watch( in, wd );
    close( in );
    close( fd );
    unlink( "data.txt" );
    return 0;
}`, run:1,
 traps:['All of these locks are advisory: a process that doesn\'t check them can still read and write.',
        'fcntl locks belong to the process and are released when ANY fd for that file is closed.',
        'F_GETLK overwrites your struct flock: reset l_type before reusing it.',
        'Don\'t mix lock kinds: unlock with the same family you locked with.',
        '"Check if the lock file exists, then create it" is two steps and races. O_CREAT | O_EXCL is one atomic step.',
        'unlink() on a file someone still has open removes the name but not the file, so IN_DELETE_SELF waits for the last close(). Close the lock file, then unlink it.']},

{id:'poll', name:'select and poll', grp:'green', lec:'L26', link:'',
 inc:['sys/select.h','poll.h','fcntl.h'],
 flow:['build the fd list','select / poll (blocks)','check each fd\'s result','read / accept the ready ones','repeat (select: rebuild the sets)'],
 f:[{s:'int select( int nfds, fd_set *rd, fd_set *wr, fd_set *ex, struct timeval *timeout );',r:'number of ready fds; 0 = timeout; -1',n:'nfds = highest fd + 1. It OVERWRITES the sets (and on Linux the timeout): rebuild them every loop.'},
    {s:'void FD_ZERO( fd_set *set );',r:'',n:'',m:1},
    {s:'void FD_SET( int fd, fd_set *set );',r:'',n:'',m:1},
    {s:'void FD_CLR( int fd, fd_set *set );',r:'',n:'',m:1},
    {s:'int FD_ISSET( int fd, fd_set *set );',r:'non-zero if fd is ready',n:'',m:1},
    {s:'int pselect( int nfds, fd_set *rd, fd_set *wr, fd_set *ex, const struct timespec *t, const sigset_t *mask );',r:'as select',n:'Swaps in a signal mask atomically while waiting.'},
    {s:'int poll( struct pollfd *fds, nfds_t nfds, int timeout_ms );',r:'number of entries with revents set; 0 = timeout; -1',n:'nfds = number of entries. Timeout in MILLISECONDS; -1 waits forever. Input not destroyed.'},
    {s:'struct pollfd { int fd; short events; short revents; };',r:'',n:'Set fd and events; read revents. A negative fd is ignored.',x:1},
    {s:'struct timeval { long tv_sec; long tv_usec; };',r:'',n:'NULL timeout = wait forever; {0, 0} = just check.',x:1}],
 k:[['POLLIN','data to read (or a connection to accept)'],['POLLOUT','writing won\'t block'],['POLLPRI','urgent data'],['POLLERR / POLLHUP / POLLNVAL','error / hung up / fd not open (revents only)'],['FD_SETSIZE','select can\'t handle fds ≥ this (1024)'],['O_NONBLOCK','with fcntl F_SETFL: return EAGAIN / EWOULDBLOCK instead of blocking']],
 code:R`#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <poll.h>
#include <sys/select.h>
#include <sys/wait.h>

int main( void ) {
    int p[2][2];
    for ( int i = 0; i < 2; i++ ) {
        pipe( p[i] );
        if ( fork() == 0 ) {                         /* child i answers after i*20 ms */
            usleep( i * 20000 );
            dprintf( p[i][1], "child %d", i );
            exit( 0 );
        }
        close( p[i][1] );
    }

    /* poll: array of { fd, events }, read revents */
    struct pollfd fds[2] = { { p[0][0], POLLIN, 0 }, { p[1][0], POLLIN, 0 } };
    int open_fds = 2;
    while ( open_fds > 0 ) {
        int ready = poll( fds, 2, 1000 );             /* 1000 ms */
        if ( ready <= 0 ) break;
        for ( int i = 0; i < 2; i++ ) {
            if ( fds[i].revents & ( POLLIN | POLLHUP ) ) {
                char buf[32] = { 0 };
                if ( read( fds[i].fd, buf, sizeof( buf ) - 1 ) > 0 ) printf( "poll: %s\n", buf );
                else { close( fds[i].fd ); fds[i].fd = -1; open_fds--; }   /* EOF */
            }
        }
    }

    /* select: rebuild the set and timeout EVERY time */
    int a[2];
    pipe( a );
    write( a[1], "x", 1 );
    fd_set rd;
    FD_ZERO( &rd );
    FD_SET( a[0], &rd );
    struct timeval tv = { 1, 0 };
    int n = select( a[0] + 1, &rd, NULL, NULL, &tv );   /* highest fd + 1 */
    printf( "select: %d ready, a[0] %s\n", n, FD_ISSET( a[0], &rd ) ? "is set" : "is not set" );
    while ( wait( NULL ) > 0 ) { }
    return 0;
}`, run:1,
 traps:['select: passing the number of fds instead of highest fd + 1.',
        'select: reusing the fd_set and timeval from the last call; both were overwritten.',
        'A closed peer shows up as readable; read() then returns 0. Treat that as "done", not as data.',
        'poll\'s timeout is milliseconds, select\'s is a struct timeval.']},

{id:'aio', name:'POSIX AIO', grp:'green', lec:'L28', link:'-lrt',
 inc:['aio.h','signal.h','errno.h'],
 flow:['zero an aiocb; set fd, buf, nbytes, offset','aio_read / aio_write','do other work','aio_error until not EINPROGRESS (or be notified)','aio_return exactly once'],
 f:[{s:'int aio_read( struct aiocb *cb );',r:'0 if queued, or -1',n:'Returns immediately. cb and buffer must live until completion.'},
    {s:'int aio_write( struct aiocb *cb );',r:'0 if queued, or -1',n:'With O_APPEND the offset is ignored.'},
    {s:'int aio_error( const struct aiocb *cb );',r:'EINPROGRESS; 0 = done OK; ECANCELED; or an errno value',n:'Call before aio_return. Any number of times.'},
    {s:'ssize_t aio_return( struct aiocb *cb );',r:'bytes transferred, or -1',n:'Exactly ONCE, after aio_error says it finished. It may be a short read.'},
    {s:'int aio_suspend( const struct aiocb *const list[], int n, const struct timespec *timeout );',r:'0 when at least one finished; -1 (EAGAIN timeout, EINTR)',n:'NULL timeout waits forever. Entries may be NULL.'},
    {s:'int aio_cancel( int fd, struct aiocb *cb );',r:'AIO_CANCELED, AIO_NOTCANCELED, AIO_ALLDONE, or -1',n:'cb NULL cancels everything on fd.'},
    {s:'int lio_listio( int mode, struct aiocb *const list[], int n, struct sigevent *sev );',r:'0, or -1',n:'LIO_WAIT blocks until all finish; LIO_NOWAIT returns at once. Set each aio_lio_opcode.'},
    {s:'struct aiocb { int aio_fildes; off_t aio_offset; volatile void *aio_buf; size_t aio_nbytes; int aio_reqprio; struct sigevent aio_sigevent; int aio_lio_opcode; };',r:'',n:'memset it to 0 first.',x:1},
    {s:'struct sigevent { int sigev_notify; int sigev_signo; union sigval sigev_value; void (*sigev_notify_function)( union sigval ); pthread_attr_t *sigev_notify_attributes; };',r:'',n:'How completion is reported.',x:1},
    {s:'void callback( union sigval sv );',r:'(your function)',y:1,sheet:true,n:'SIGEV_THREAD runs it on a new thread; sv.sival_ptr is whatever you stored.',x:1}],
 k:[['SIGEV_NONE','no notification: poll aio_error'],['SIGEV_SIGNAL','send sigev_signo; si_value carries the pointer'],['SIGEV_THREAD','call sigev_notify_function on a new thread'],['EINPROGRESS','aio_error: not finished'],['ECANCELED','aio_error: it was cancelled'],['AIO_CANCELED / AIO_NOTCANCELED / AIO_ALLDONE','aio_cancel results'],['LIO_WAIT / LIO_NOWAIT','lio_listio mode'],['LIO_READ / LIO_WRITE / LIO_NOP','aio_lio_opcode']],
 code:R`#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>
#include <fcntl.h>
#include <unistd.h>
#include <aio.h>
#include <semaphore.h>

#define CHUNK 8
sem_t done;

void on_complete( union sigval sv ) {           /* SIGEV_THREAD callback */
    struct aiocb *cb = sv.sival_ptr;
    ssize_t n = aio_return( cb );               /* exactly once */
    printf( "callback: %zd bytes: %.*s\n", n, (int) n, (char *) cb->aio_buf );
    sem_post( &done );
}

int main( void ) {
    int fd = open( "aio.txt", O_RDWR | O_CREAT | O_TRUNC, 0644 );
    write( fd, "0123456789abcdefXYZ", 19 );

    /* 1. one read, polled with aio_error */
    char *buf = malloc( CHUNK );                /* outlives the call */
    struct aiocb cb;
    memset( &cb, 0, sizeof( cb ) );
    cb.aio_fildes = fd; cb.aio_buf = buf; cb.aio_nbytes = CHUNK; cb.aio_offset = 0;
    aio_read( &cb );
    while ( aio_error( &cb ) == EINPROGRESS ) { /* do other work */ }
    if ( aio_error( &cb ) == 0 ) printf( "polled: %zd bytes\n", aio_return( &cb ) );

    /* 2. two reads at once with lio_listio, offsets don't overlap */
    struct aiocb a, b;
    char ba[CHUNK], bb[CHUNK];
    memset( &a, 0, sizeof( a ) ); memset( &b, 0, sizeof( b ) );
    a.aio_fildes = b.aio_fildes = fd;
    a.aio_buf = ba; b.aio_buf = bb;
    a.aio_nbytes = b.aio_nbytes = CHUNK;
    a.aio_offset = 0; b.aio_offset = 16;        /* b is a short read: 3 bytes */
    a.aio_lio_opcode = b.aio_lio_opcode = LIO_READ;
    struct aiocb *list[2] = { &a, &b };
    lio_listio( LIO_WAIT, list, 2, NULL );      /* blocks until both finish */
    printf( "lio: %zd and %zd bytes\n", aio_return( &a ), aio_return( &b ) );

    /* 3. notification on a new thread */
    sem_init( &done, 0, 0 );
    struct aiocb *c = calloc( 1, sizeof( struct aiocb ) );
    c->aio_fildes = fd; c->aio_buf = buf; c->aio_nbytes = CHUNK; c->aio_offset = 8;
    c->aio_sigevent.sigev_notify = SIGEV_THREAD;
    c->aio_sigevent.sigev_notify_function = on_complete;
    c->aio_sigevent.sigev_value.sival_ptr = c;
    aio_read( c );
    sem_wait( &done );                           /* don't free or exit before it's done */

    free( c ); free( buf );
    close( fd ); unlink( "aio.txt" );
    return 0;
}`, run:1,
 traps:['A stack buffer or aiocb in a function that returns before the I/O finishes.',
        'Calling aio_return twice, or before aio_error says the operation is done.',
        'Reusing one aiocb for a second request while the first is in flight.',
        'printf inside a SIGEV_SIGNAL handler is not async-signal-safe (SIGEV_THREAD callbacks are ordinary threads).']},

{id:'event', name:'libevent', grp:'green', lec:'L29', link:'-levent',
 inc:['event2/event.h','event2/bufferevent.h','event2/thread.h'],
 flow:['event_base_new','event_new( base, fd, EV_READ | EV_PERSIST, cb, arg )','event_add','event_base_dispatch (runs callbacks)','event_free, event_base_free'],
 f:[{s:'struct event_base *event_base_new( void );',r:'base, or NULL',n:''},
    {s:'struct event *event_new( struct event_base *b, evutil_socket_t fd, short what, event_callback_fn cb, void *arg );',r:'event, or NULL',n:'fd -1 for a pure timer. what: EV_READ | EV_WRITE | EV_PERSIST …'},
    {s:'void callback( evutil_socket_t fd, short what, void *arg );',r:'(your function)',y:1,sheet:true,n:'Test what with &: if ( what & EV_TIMEOUT ).',x:1},
    {s:'int event_add( struct event *ev, const struct timeval *tv );',r:'0, or -1',n:'tv NULL = no timeout. Without EV_PERSIST, re-add after each firing.'},
    {s:'int event_del( struct event *ev );',r:'0, or -1',n:''},
    {s:'void event_free( struct event *ev );',r:'nothing',n:''},
    {s:'int event_base_dispatch( struct event_base *b );',r:'0 if stopped by loopexit / loopbreak; 1 if it ran out of events; -1 on error',n:'Runs until nothing is pending, or until loopexit / loopbreak.'},
    {s:'int event_base_loop( struct event_base *b, int flags );',r:'as dispatch',n:'EVLOOP_ONCE, EVLOOP_NONBLOCK, EVLOOP_NO_EXIT_ON_EMPTY.'},
    {s:'int event_base_loopexit( struct event_base *b, const struct timeval *tv );',r:'0, or -1',n:'Stop after running the active callbacks (after tv, if given).'},
    {s:'int event_base_loopbreak( struct event_base *b );',r:'0, or -1',n:'Stop right after the current callback.'},
    {s:'void event_base_free( struct event_base *b );',r:'nothing',n:''},
    {s:'void libevent_global_shutdown( void );',r:'nothing',n:'Optional, very last.'},
    {s:'int evthread_use_pthreads( void );',r:'0, or -1',n:'Before creating the base, if several threads use it. Link -levent_pthreads.'},
    {s:'struct bufferevent *bufferevent_socket_new( struct event_base *b, evutil_socket_t fd, int options );',r:'bufferevent, or NULL',n:'fd -1 to connect later. BEV_OPT_CLOSE_ON_FREE.'},
    {s:'void bufferevent_setcb( struct bufferevent *bev, bufferevent_data_cb readcb, bufferevent_data_cb writecb, bufferevent_event_cb eventcb, void *arg );',r:'nothing',n:'Callbacks fire on watermarks, not every byte.'},
    {s:'int bufferevent_enable( struct bufferevent *bev, short what );',r:'0, or -1',n:'bufferevent_enable( bev, EV_READ ) or reads never fire.'},
    {s:'int bufferevent_socket_connect( struct bufferevent *bev, const struct sockaddr *addr, int len );',r:'0, or -1',n:'Result arrives in the event callback: BEV_EVENT_CONNECTED or BEV_EVENT_ERROR.'},
    {s:'size_t bufferevent_read( struct bufferevent *bev, void *data, size_t size );',r:'bytes read',n:''},
    {s:'int bufferevent_write( struct bufferevent *bev, const void *data, size_t size );',r:'0, or -1',n:''},
    {s:'void bufferevent_free( struct bufferevent *bev );',r:'nothing',n:''}],
 k:[['EV_TIMEOUT','0x01: the timeout passed'],['EV_READ / EV_WRITE','0x02 / 0x04: fd ready'],['EV_SIGNAL','0x08: a signal arrived'],['EV_PERSIST','0x10: stay active after firing'],['EV_ET','0x20: edge-triggered'],['EVLOOP_ONCE / EVLOOP_NONBLOCK / EVLOOP_NO_EXIT_ON_EMPTY','event_base_loop flags'],['BEV_OPT_CLOSE_ON_FREE','close the fd when the bufferevent is freed'],['BEV_EVENT_CONNECTED / BEV_EVENT_ERROR / BEV_EVENT_EOF / BEV_EVENT_TIMEOUT','bufferevent event bits']],
 code:R`#include <stdio.h>
#include <unistd.h>
#include <event2/event.h>

struct state { struct event_base *base; int ticks; };

void on_timer( evutil_socket_t fd, short what, void *arg ) {
    struct state *s = arg;
    if ( what & EV_TIMEOUT ) printf( "tick %d\n", ++s->ticks );
    if ( s->ticks == 3 ) event_base_loopexit( s->base, NULL );   /* finish this round, stop */
}

void on_readable( evutil_socket_t fd, short what, void *arg ) {
    char buf[32] = { 0 };
    ssize_t n = read( fd, buf, sizeof( buf ) - 1 );
    if ( n > 0 ) printf( "fd %d readable: %s\n", (int) fd, buf );
}

int main( void ) {
    struct state s = { event_base_new(), 0 };
    int p[2];
    pipe( p );

    struct event *timer = event_new( s.base, -1, EV_PERSIST, on_timer, &s );   /* fd -1 */
    struct timeval every = { 0, 10000 };                                    /* 10 ms */
    event_add( timer, &every );

    struct event *rd = event_new( s.base, p[0], EV_READ, on_readable, NULL ); /* fires once */
    event_add( rd, NULL );
    write( p[1], "hello", 5 );

    event_base_dispatch( s.base );          /* runs callbacks until loopexit */

    event_free( rd );
    event_free( timer );
    event_base_free( s.base );
    return 0;
}`, run:1,
 traps:['Forgetting EV_PERSIST and wondering why the event fires only once.',
        'Freeing the base before its events, or an event while it is still pending inside the loop.',
        'Bufferevents: not calling bufferevent_enable( bev, EV_READ ), so the read callback never runs.',
        'loopexit lets active callbacks finish; loopbreak stops right after the current one.']}
];
if (typeof module !== 'undefined') module.exports = LIBS;
