# ECE 252 — Lecture summaries (L01–L30)

Exam-oriented summaries of every lecture in `lectures/`, written from the LaTeX notes, slides, code examples and the exam reference sheet. Items marked [slides], [ref sheet], [DERIVED], [NOT IN NOTES] or [NOTES TYPO] are flagged as such.

# ECE 252 — Lectures 1–8 Exam-Prep Summary

Sources: L01–L08.tex (notes, read in full), L0x-slides.tex (skimmed; slide-only content is marked [slides]), code-examples (fork-simple.c, fork.c, fork2.c, fork3.c, signal.c, msgq.c, curl.c, compilation.txt), and referencesheet/ece252-referencesheet.tex (the exam reference sheet, marked [ref sheet]). Content not in the notes is flagged. All lectures are by Jeff Zarnett.

---

## L01: Introduction and Our C Toolkit

**Overview.** Defines the OS, systems programming, and concurrency vs parallelism, then reviews the C conventions the course relies on: struct/typedef, the three kinds of memory, malloc/free, pointers, arrays, strings, errno, printf, #define, main's arguments, and void*.

### Concepts
- **Operating system.** It is software between the hardware and applications.
  - The course's analogy is the computer's **"secretary"**, i.e. a **resource manager**.
  - It allocates CPU time and memory, tracks who owns what, and decides between conflicting requests.
  - It abstracts the hardware, so Hello World doesn't need rewriting for each hardware combination.
  - It enforces rules so programs "play fairly", and it helps programs that want to co-operate.
  - Unlike a secretary, the OS usually runs while programs sleep, and it must put itself to sleep so programs can run.
- **Systems programming.** This is the layer just above the OS. System programs ship with the OS but are **not part of the kernel**.
  - Examples: **File Manipulation**; **Communication** (remote login, file transfer, downloads, messaging); **Process and Thread Management**.
  - It is harder than normal programming: it may need hardware knowledge, debugging is limited, and it **must handle concurrency**.
  - What defines it: asking the OS to do things a program isn't allowed to do itself.
- **Concurrent vs parallel (exact definitions).**
  - A program is **concurrent** if it can support two or more actions **in progress** at the same time.
  - It is **parallel** if it can have two or more actions **executing simultaneously**.
- **Concurrency trade-offs.** The advantage is speed-up: more work in the same time. The drawbacks are that it is harder to write and harder to be sure it is correct.
- **How a concurrency bug can show up:** (1) consistently wrong; (2) different results on consecutive runs with the same input; (3) correct only some of the time.
- **Payroll example:** a system that is 98% correct, with 26 pay periods a year, would likely fail to pay you within two years. Correctness matters.

### C toolkit facts and gotchas
- **Single-pass compiler.** If `foo` calls `bar` and `bar` is defined later, compilation fails. Fix it by moving `bar` earlier or adding the prototype `int bar(int v1, int v2);`.
- An **"implicit declaration"** warning means a header is missing; include it.
- **No `bool`** by default. Use int (0 = false, 1 = true) or `<stdbool.h>`.
- **Before C99**, variables could only be declared at the start of a block, so `for (int i...)` failed. The course assumes C99 or later, and `//` comments are allowed. compilation.txt says to compile with `gcc -std=c99`, adding `-pthread` and `-g` as needed.
- **struct** is just a grouping of variables. There are no classes, methods or access modifiers, and members are accessed with `.`.
- **typedef.** `typedef struct point {double x,y,z;} point_t;` lets you write `point_t`. The tag is optional, and both forms are equivalent. The `_t` suffix is "discouraged" for your own types but is only a convention (e.g. `pid_t`).
- **The three kinds of memory are global, stack and heap.**
  - **Stack** memory is local and discarded when the function returns. It holds **garbage until initialized** (a frequent bug), and it is limited in size.
  - **Global** variables are declared outside any function. Heavy use signals poor design. They may be zero-initialized, but don't count on it.
  - **Heap** memory is explicitly requested with malloc and explicitly freed. It is large but not infinite.
- **malloc(bytes).**
  - Always use `sizeof`, because type sizes vary by implementation (an int is not necessarily 4 bytes).
  - `sizeof(point_t)` updates automatically if the struct changes.
  - **Do not cast** malloc's return value in C (unlike C++).
  - The memory is uninitialized.
- **free(ptr).** No size is needed.
  - Forgetting to free causes a **memory leak**, which slows long-running (24/7) programs and can eventually crash them. Always plan where the memory gets freed; it may be in another function. Check the documentation for functions that allocate memory on your behalf.
  - free only marks memory as available; it doesn't erase it. Use-after-free can work in testing and crash in production. One convention is to set the pointer to 0 after freeing.
  - **Double free** very likely crashes immediately, and so does freeing stack memory.
- **Pointer operators.** `*` declares a pointer and dereferences it. `&` is the address-of operator; use it to pass a stack variable to a function that takes a pointer. Caution: stack memory doesn't outlive its function, and sometimes not a loop iteration.
- **Arrow:** `p->x` is identical to `(*p).x`.
- **Arrays.**
  - Stack: `int array[10];`. Heap: `int* array = malloc(10*sizeof(int));`, freed with plain `free(array)`.
  - Initialize with a loop or `memset(array, 0, 10*sizeof(int))` (needs string.h). memset converts the value to unsigned char, so it is "pretty much only good for initializing to 0".
  - There is **no bounds checking**: reading past the end gives garbage or a crash. Pass the length as a separate parameter.
- **Strings** are `char*` terminated by a zero byte, `'\0'`, which is not the character `'0'`. Literals get the terminator automatically. When you build a string yourself, add the terminator and allocate room for it.
- **Function convention.** The first parameter is the one modified. An int return value is a result code: **0 means success, nonzero is an error code** to look up.
- **errno.** Include `errno.h` and declare `extern int errno;`. Library calls set it on failure, e.g. `EIO` or `ECONNREFUSED` (111), which is more helpful than a bare -1. [ref sheet] `strerror(errno)` gives a text description.
- **printf.**
  - Use `%d` or `%i` for a signed int and `%.1f` for a double with one decimal place.
  - Format specifiers match arguments **in order**.
  - A wrong specifier (a double printed with `%d`) prints garbage, and too few arguments makes printf read garbage off the stack.
  - [ref sheet] `%lu` is unsigned long and `%s` is a string.
- **#define pitfall.** Substitution is literal. With `#define VALUE 2 * 25 + 4`, `VALUE * 2` becomes `2*25+4*2` = **58, not 108**. Fix it with parentheses ("Because BEDMAS").
- **main.** The signature is `int main(int argc, char** argv)`.
  - For `./a.out Hello 17`: argc = 3; argv[0] = "./a.out"; argv[1] = "Hello"; argv[2] = "17".
  - Arguments are **strings**, so convert numbers with `atoi(argv[2])`.
  - Return 0 on success and nonzero (e.g. -1) on error.
- **void\*** is a pointer **with no type**, not a pointer to nothing (e.g. memset's first argument).

**Traps:** uninitialized memory; sizeof; #define without parentheses (58 vs 108); argv[0] is the program name; arguments are strings; concurrent ≠ parallel; use-after-free and double free; `'\0'` vs `'0'`.

---

## L02: Interrupts & System Calls

**Overview.** Covers the hardware needed to run a program, the CPU and its registers, and interrupts (sources, handling, priority, sequential vs nested, saving state). Then traps, dual-mode operation with the mode bit, and the exact 8-step system-call sequence, using `read()`.

### Concepts
- **What a program needs to run:** a program is instructions plus data. Running it needs **Main Memory**, the **System Bus** and the **Processor**.
- **The CPU** runs the **fetch-decode-execute** cycle. Overlapping those steps is a **pipeline**. The **word** is the largest unit the processor operates on (a 32-bit CPU has a 32-bit word).
- **Privileged instructions.** Some instructions are supervisor-mode only, e.g. disabling interrupts; running them in user mode is an error.
- **Registers** hold data, instructions and temporary results. They are usually word-sized, and managing them is partly the OS's job. [slides] The key registers are:
  - **Program Counter:** the next instruction.
  - **Status Register:** flag bits.
  - **Instruction Register:** the most recently fetched instruction.
  - **Stack Pointer:** the top of the stack.
  - **General Purpose Registers.**
- **Polling vs interrupts.** The analogy is a book walked 550 km from Ottawa. **Polling** means checking periodically, which is wasteful. An **interrupt** is a notification, like a knock on the door. Interrupts exist primarily to improve **processor utilization**, the fraction of time the CPU does useful work.
- **The 4 interrupt sources:**
  - **Program** (division by zero).
  - **Timer** (updating the system clock).
  - **Input/Output** (a controller signals success or failure).
  - **Hardware Failure** (power failure).
- **Handling an interrupt** (professor-and-student analogy): pause, **save state**, handle the interrupt, **restore state**, continue.
  - **The OS is responsible for saving the state, handling the interrupt, and restoring the state.**
  - Ignoring an interrupt is possible but rare.
  - Interrupts can be **disabled**; the pending ones are handled when they are re-enabled.
  - Interrupts have **priorities**: the highest pending one goes first.
- **Multiple interrupts (diagram).**
  - (a) **Sequential:** the user program goes to handler X, X returns to the user program, and then the pending interrupt runs handler Y, which returns to the user program. Handlers often disable interrupts to get this behaviour.
  - (b) **Nested:** the user program goes to X; while X runs, Y interrupts it. Y runs and returns to X, X finishes, and X returns to the user program.
  - **Combined:** a low-priority handler can be suspended for a high-priority one. A medium-priority interrupt that arrives during the high-priority handler **waits until it completes**.
- **Saving and restoring state.** Registers (PC, IR, etc.) are **pushed onto the stack**, then popped and reloaded. Execution continues "almost" as if nothing happened.
- **Multiprogramming.** Because the state is saved, the OS may resume a *different* program. Which one is a scheduling decision, mostly out of the programmer's control.
- **Trap: a software-generated interrupt** (also called an exception). It is caused by an error (e.g. an invalid instruction) or by a user program's request.
  - On an error, the exception usually goes to the program, which is usually fatal unless the program handles it.
  - The intentional use is how a program gets the "sleeping" OS's attention.
- **Dual mode.** Kernel (supervisor) mode allows everything; even disk reads and console output need privileged instructions.
  - **Modern processors use a mode bit.** The system **boots in kernel mode**, and **user programs always start in user mode**.
  - On a trap or interrupt, the bit is set to kernel; it is set back to user before the program resumes.
  - **Diagram (trap.png):** user process executing → calls system call → **trap (mode bit = 0)** → kernel executes the system call → **return (mode bit = 1)** → return from system call. User mode is bit = 1 and kernel mode is bit = 0; these values come from the figure, not the prose.
- **Why dual mode.** "With great power comes great responsibility." It protects integrity against errant and malicious programs; for example, the OS makes Program 2 wait its turn for the disk instead of trusting it to play nicely.
  - **Trade-off:** mode switches cost instructions and time, and running everything in kernel mode would be faster. The security benefit is judged worth the cost.

### APIs
- **`ssize_t read(int file_descriptor, void *buffer, size_t count);`**
  - It returns the number of bytes read. That is normally `count`, **fewer near end of file**, and **0 at EOF** (the example loop breaks on 0).
  - The file descriptor comes from `int fd = open(argv[1], O_RDONLY);`, which returns -1 on failure. Close it with `close(fd)`.
- **readfile pattern.** Allocate a 256-byte buffer. Then loop: memset the buffer to 0, call `read(fd, buf, buf_size - 1)` (the -1 leaves room for the null terminator so `printf("%s")` is safe), and break on 0. Free the buffer at the end.
- Reading documentation is a key skill (man7.org, linux.die.net).
- [ref sheet] `open` flags, combined with `|`:
  - `O_RDONLY`, `O_WRONLY`, `O_RDWR`, `O_APPEND`, `O_TRUNC`, `O_CREAT`.
  - `O_EXCL` with `O_CREAT` fails if the file exists.
  - `write(fd, buf, count)` returns the number of bytes written.

### The system-call sequence (8 steps, in order)
1. The user program pushes the arguments onto the stack.
2. The user program invokes the system call (a normal function call).
3. The system call puts its identifier (the system call number) in the designated location, typically a register.
4. The system call issues the `trap` instruction.
5. The OS responds to the interrupt and examines the identifier. It is now in kernel mode, at the trap handler's predefined location.
6. The OS runs the handler that matches the identifier.
7. When the handler finishes, control exits the kernel and goes back to the system call, in user mode.
8. The system call returns control to the user program.

**Traps:** a trap is a *software* interrupt; the OS isn't running while the user program runs; mode switches cost time; `read` can return fewer bytes than requested; in the figure, kernel mode = bit 0.

---

## L03: The File System

**Overview.** Covers file attributes and the six basic file operations; C file I/O (fopen modes, fseek, remove, fprintf/fscanf); locking with flock and fileno; how deleting an open file differs on Windows and UNIX; directories and their operations; paths; hard links vs symlinks; and UNIX permissions in symbolic and octal form.

### Concepts
- **A file is a logical unit for organizing bytes.** UNIX says **"Everything is a file"**: devices and other resources are treated as files, so the same functions apply. The file's creator defines its content.
- **The 7 attributes:**
  - **Name** (human-readable).
  - **Identifier** (a unique number).
  - **Type.**
  - **Location** (device and physical location).
  - **Size** (current, and possibly maximum).
  - **Protection** (owner and rwx rights).
  - **Time, Date, User ID.**

  Directories are also like files stored on disk.
- **The 6 basic operations:** Create, Write, Read, Reposition, Delete, Truncate. Rename and similar are only "nice to have".
  - **Create:** find space, allocate it and mark it, then add the file to its directory.
  - **Write:** needs the name or ID plus the data. It replaces or appends, and a write pointer tracks the position.
  - **Read:** needs the name or ID plus a memory destination, and uses a read pointer.
  - **Truncate:** erases the contents but **keeps the attributes**. Length goes to 0 and the data area is freed.
  - **Reposition (seek):** read and write may share one "current position pointer".
  - **Delete:** find the file, mark its space free, and remove it from the directory. The **data isn't erased** and may be recoverable. Secure delete overwrites it with zeros.
  - Copy = create + read + write.
  - Apart from create and delete, every operation needs an **open** file. The OS tracks each process's open files, and termination closes them ("hopefully").
- **Don't repeatedly open and close** the same file; keeping it open is fine if you'll use it again soon.

### APIs
- **`FILE* fopen(const char* filename, const char* mode)`** returns NULL on failure; close with `fclose`. Creating, reading, writing and truncating all involve the open call.

| Mode | Meaning |
|---|---|
| `r` | Read; positioned at the start |
| `w` | **Truncate to 0 or create**, for writing; positioned at the start |
| `a` | Append; created if missing; positioned at the end |
| `r+` | Read and write; positioned at the start |
| `w+` | Read and write; created if missing, **otherwise truncated**; positioned at the start |
| `a+` | Read and append; created if missing; writes always go to the end. **POSIX is silent on the initial read position**: glibc starts at the beginning, Android/BSD/macOS at the end |

  - Add `b` for binary (e.g. `rb`).
  - **C11 adds `x`**, which makes any write-mode open fail if the file exists.
- **`fseek`** repositions the pointer.
  - It can land in the middle of a multi-byte character.
  - It **can't seek for writing in append mode**.
  - Reads advance the pointer themselves: read 48 bytes, then seek 48 forward, and you are 96 bytes from the start.
  - [ref sheet] `int fseek(FILE*, long offset, int origin)` with `SEEK_SET` or `SEEK_CUR`.
- **`remove(filename)`** deletes a file.
- **Locks** can be exclusive or shared.
  - **Windows** locks open files: a file open in some program **cannot be deleted**.
  - **UNIX doesn't lock by default.** An open file can be deleted; it disappears from the directory, but the program holding it can still use it, and its space is freed once no program has it open.
  - **`int fileno(FILE*)`** converts a `FILE*` to a file descriptor. **`int flock(int fd, int type)`** ("File-Lock") takes `LOCK_EX` (exclusive), `LOCK_SH` (shared) or `LOCK_UN` (unlock).
  - Example: `int fd = fileno(f); int result = flock(fd, LOCK_EX);`
- **`fprintf(FILE*, fmt, ...)`** works like printf.
- **`fscanf(fp, "%d,%d\n", &i, &isquared)`** returns the **number of items read**; the example loops `while (... == 2)`. **`%d` skips leading whitespace**, which causes subtle bugs. scanf and getline are also mentioned.
- [ref sheet] also lists fread/fwrite, rename, fcntl/lockf and inotify; these are not covered in L03's text.

**File types.** Extensions are only hints. Any program can open any file, and the OS can set a default program per extension.

### Directories
- **A directory is a symbol table** mapping names to directory entries.
- **The 6 directory operations:**
  - **Search** (by name, possibly by contents).
  - **Add a File.**
  - **Remove a File.**
  - **List a Directory.**
  - **Rename a File** (its position may change if the listing is sorted).
  - **Navigate the File System.**
- **Tree structure.** The root is `/`.
  - An **absolute path** starts at the root, e.g. `/bin/ls`.
  - A **relative path** starts from the current directory: `gcc code/example.c` run in `/home/jz/ece252/` refers to `/home/jz/ece252/code/example.c`.
- **Deleting a non-empty directory.** The OS either refuses or deletes recursively. A recycle bin or trash moves files instead of deleting them.
- **Links: one copy of a file with several names.**
  - **Symlink:** a reference **by file name**, like a shortcut. If the target is deleted, the symlink **dangles** and using it is an error. Finding all links to clean them up is expensive.
  - **Hardlink:** a second pointer to the underlying file. The file stays on disk until the **last hardlink is removed**. This works by **reference counting**: the file is deleted only when the count reaches 0.

### Permissions
- **Controllable operations:** Read, Write, Execute, Append, Delete, List.
- **The UNIX scheme.** Each file has an owner and a group, with rwx permissions for the owner, the group and everyone.
  - It uses **10 bits**: the **directory bit** first, then rwx for the owner, the group and everyone.
  - It is displayed as 10 characters using `d`, `r`, `w`, `x` and `-`. Example: `-rwxr-----` means a regular file where the owner has rwx, the group has r, and others have nothing.
- **Effective permission.** The **owner gets the owner bits even if the group or everyone has different ones**. Precedence runs left to right: owner > group > everyone.
- **Octal:** r = 4, w = 2, x = 1. `750` means owner rwx (7), group r-x (5), others none (0).
- **Out of scope:** setuid, setgid, the sticky bit, and permissions on directories.
- **Weakness:** the scheme is coarse-grained, with only three classes.

**Traps:** w and w+ truncate; a+ read position depends on platform; deleting doesn't erase data; UNIX lets you delete an open file but Windows doesn't; symlink vs hardlink after deletion; owner bits apply even if they are more restrictive than the group's; octal conversion; fscanf returns a count.

---

## L04: Processes

**Overview.** Covers the process and its PCB, process switching, creation (3 events) and termination (4 reasons), UNIX vs Windows hierarchies, zombies and orphans, the **Five-State Model** (8 transitions), and the **Seven-State Model** with swapping.

### Definitions
- **A process is "a program in execution".** It has 3 parts:
  1. The instructions and data (the compiled executable).
  2. The current state.
  3. The resources needed to execute.

  Two instances of the same program are two separate processes.
- **Process Control Block (PCB).** This is the OS's data structure for a process. It is created and updated by the OS, kept in memory in a container such as a list, and discarded after cleanup. Its fields are:
  - **Identifier:** a unique integer that increments, and resets on reboot.
  - **State.**
  - **Priority.**
  - **Program Counter\*.**
  - **Register Data\***, also called context data.
  - **Memory Pointers.**
  - **I/O Status Information.**
  - **Accounting Information** (optional but common).

  The starred fields are saved only "when needed": when a **trap/system call or process switch** suspends the process. They are not updated while it runs.
- **Process switch diagram.**
  1. P0 is executing when an interrupt or system call occurs.
  2. The OS **saves state into PCB0** and **reloads state from PCB1**. P1 executes while P0 is idle.
  3. On the next interrupt or system call, the OS saves state into PCB1 and reloads from PCB0, and P0 executes again.
- **Creation and removal.** On creation the OS makes and initializes a PCB, with the initial state and the PC at the start of main, and adds it to its set. On termination it may collect accounting info and then removes the PCB.

### Lifecycle
- **3 creation events:**
  1. System boot.
  2. A user requests a new process.
  3. One process spawns another (the **parent** spawns the **child**).

  An embedded system may create all its processes at boot. A **daemon** is a UNIX background process, e.g. `sshd`.
- **4 ways a process dies:**
  1. **Normal exit** (voluntary).
  2. **Error exit** (voluntary), e.g. a missing permission or a compiler given a nonexistent file.
  3. **Fatal error** (involuntary), e.g. stack overflow or division by zero. A process can handle it if it registered to.
  4. **Killed by another process** (involuntary), e.g. Task Manager, or `ps` + `kill`. The killer needs rights over the victim: usually only your own processes, unless you are an admin.
- **Killing a parent doesn't kill its children** in UNIX or Windows; either can outlive the other.
- **UNIX hierarchy.** A process has one parent and zero or more children. A process and its descendants form a **process group**, and a signal such as Ctrl-C can go to the whole group. **`init`** is the first process and the ancestor of all (like Java's Object). **A UNIX process cannot disinherit a child.**
- **Windows** has **no real hierarchy**. The parent gets a reference to the child, which it can pass to another process ("adoption").
- **Return code.** 0 usually means success. It is ignored when a program is run from the command line or an icon, but a UNIX parent can collect it.
- **Zombie.** A child that has finished, but whose parent hasn't yet collected its return value. It is "dead but not gone": its PCB entry stays and it holds its resources until the parent's `wait` collects the value (it is "reaped").
- **Orphan.** A child whose parent died first. It is **adopted by init**, which waits on all its children and discards the values, so they don't become zombies. Daemons are orphaned intentionally.

### The Five-State Model
- **States:**
  - **Running:** executing now.
  - **Ready:** not running, but would run if the scheduler selected it.
  - **Blocked:** not running and can't run until some event happens.
  - **New:** just created, not yet added to the ready list. It is **on disk, not in memory**; the OS may limit how many processes run concurrently.
  - **Terminated:** finished but not yet reaped (the zombie state).
- **The 8 transitions:**
  1. **Create:** → New.
  2. **Admit:** New → Ready.
  3. **Dispatch:** Ready → Running.
  4. **Suspend:** Running → Ready (paused, but can still run).
  5. **Exit:** Running → Terminated (return value available).
  6. **Block:** Running → Blocked (requested a resource it couldn't get right away).
  7. **Unblock:** Blocked → Ready.
  8. **Reap:** Terminated → gone (wait collects the value and resources are released).
- **Two unshown Exit transitions:** Ready → Terminated and Blocked → Terminated, when a process is killed (or under an OS policy of killing children).
- **Traps:**
  - In this course **"Suspend" means Running → Ready** (preemption), not swapping.
  - There is **no Blocked → Running edge**; only Ready is dispatched.

### Swapping and the Seven-State Model
- **Why swap.** PCBs are small (a few KB), but stack and heap can be gigabytes. When memory runs short, processes are partly moved to disk. This is very expensive ("seven eternities"), so prefer swapping **blocked** processes.
- **Why one swapped state isn't enough.** A single "Swapped" state (the 6th state: blocked and not in memory) fails in two cases:
  1. Every process is ready but memory is short.
  2. The OS can't tell which swapped processes have had their event occur, and it won't guess.

  So it is split into **Ready/Swapped** and **Blocked/Swapped**.
- **The 7 states:** New, Ready, Running, Blocked, Terminated, Ready/Swapped, Blocked/Swapped.
- **Transitions (from the figure):**
  - **Create:** → New.
  - **Admit:** New → **Ready/Swapped**. New processes don't start in memory.
  - **Swap In:** Ready/Swapped → Ready.
  - **Swap Out:** Ready → Ready/Swapped.
  - **Dispatch:** Ready → Running.
  - **Suspend:** Running → Ready.
  - **Block:** Running → Blocked.
  - **Unblock:** Blocked → Ready.
  - **Swap Out:** Blocked → Blocked/Swapped.
  - **Swap In:** Blocked/Swapped → Blocked. This edge is in the figure; the [slides] say to avoid swapping in a process that will just stay blocked.
  - **Unblock:** Blocked/Swapped → **Ready/Swapped**.
  - **Exit:** Running → Terminated.
  - **Reap.**
  - Plus unshown Exit transitions when a process is killed, wherever it is.

**Traps:** zombie vs orphan; Terminated = zombie; New is on disk; in the 7-state model Admit goes to Ready/Swapped; Blocked/Swapped unblocks to Ready/Swapped, not Ready; killing a parent doesn't kill its children; Windows has no hierarchy.

---

## L05: Processes in UNIX

**Overview.** Covers pids and the UNIX process tree, `ps`, running in the background with `&` and `screen`, the fork/exec/wait/exit workflow with code, the fork design problem (WEXITSTATUS), the fork bomb (2^n), and an introduction to signals (the POSIX table, kill from the shell, uncatchable signals).

### Concepts
- **Every process descends from init** (or launchd). **init always has pid 1**, and killing it may crash or reboot the system. A stuck process can be killed with `kill -9 24601`, and `ps` lists processes.
- **Process tree.** Each login spawns a `login` process, which spawns the shell (`bash`). The shell creates a process for each command and **waits** for it before showing the prompt again.
- **Background with `&`.** For example `gcc fork.c &` returns immediately. The shell prints `[1] 34429` (job number and pid) and later `[1]+ Done gcc fork.c`.
  - Background output still goes to the console unless redirected (`cat fork.c > logfile.txt &`).
  - Example: `sudo service xyz start &`, then `tail -f /var/log/xyz/console.log`.
- **`screen`** is for interactive processes, e.g. `screen vi fork.c`. You can detach and reattach, and it survives logout.

### fork, exec, wait and exit
- **The workflow:** the parent calls `fork`; it may then `wait`, blocking until the child completes; the child returns a value through `exit`; the parent gets that value from `wait`.
- **`fork()`** creates a new process as a copy of the caller. **Both processes continue after the fork statement.**
  - It returns **< 0 on failure**, **0 in the child**, and **> 0 (the child's pid) in the parent**.
- **`exec`** (and its variants) **replaces the process's memory space with a new program**, loading the binary and starting it.
  - It is optional; a child can stay a clone.
  - Example: `execlp("/bin/ls","ls",NULL);`
  - [ref sheet] `int execlp(const char *file, const char *arg, ... /*(char*)NULL*/);` The argument list is NULL-terminated, and arg0 repeats the name.
- **`wait(&status)`** blocks until a child ends and stores the status word. [slides] It **returns the child's pid**, so the parent knows which child ended.
- **`exit(status)`** ends the process normally; **`return` from main has the same effect**.
- **`WEXITSTATUS(status)`** extracts the child's exit code.
- [ref sheet] prototypes:
  - `pid_t wait(int*);`
  - `pid_t waitpid(pid_t pid, int *status, int options); /* 0 for options fine */`
  - `int WEXITSTATUS(int);`
  - `pid_t getpid();`
  - `void exit(int);`
- **waitpid in the code examples** is always `waitpid(pid, &child_status, 0)`, which waits for a specific child. **The notes don't cover any waitpid options (WNOHANG etc.) or WIFEXITED.**
- Not in the notes: on Linux the raw status for `exit(1)` is 256, which is why WEXITSTATUS is needed. The slides mention a live demo where the child exits with code 1, and fork.c and fork3.c print the raw status.
- **Fork diagram:** the parent reaches `pid = fork()`.
  - The parent branch (pid > 0) goes to `wait()`.
  - The child branch (pid = 0) goes to `exec()`, then `exit()`, which feeds `wait()`.
  - Then the parent resumes.
- [slides] **After a fork, the scheduler picks one of:**
  1. The parent, with the child Ready.
  2. The child, with the parent Ready.
  3. Another process, with both Ready.

  So **the order of output is not guaranteed**.

**Canonical example:**
```c
pid = fork();
if (pid < 0) { fprintf(stderr,"Fork Failed"); return 1; }
else if (pid == 0) { execlp("/bin/ls","ls",NULL); }
else { wait(&childStatus); printf("Child Complete with status word: %i \n", childStatus); }
```
The output is the ls listing, then "Child Complete ... 0". The parent waits, so the listing comes first. The sample output in the notes says "status:" while the code says "status word:", a minor inconsistency.

**Fork design problem.** The child runs `execute_B()` and returns its result; the parent runs `execute_A()` and then waits. The program prints "Error N Occurred." for each error (both if both fail), or "Completed." if both succeed. main returns 0 on success, -1 otherwise.
```c
pid = fork();
if (pid < 0) return -1;
else if (pid == 0) return execute_B();
else { parent_result = execute_A(); wait(&child_result); }
if (child_result == 0 && parent_result == 0) { printf("Completed.\n"); return 0; }
if (child_result != 0) printf("Error %d Occurred.\n", WEXITSTATUS(child_result));
if (parent_result != 0) printf("Error %d Occurred.\n", parent_result);
return -1;
```
Points to notice:
- The child's return from main acts as exit.
- The parent does its own work before waiting.
- WEXITSTATUS is applied only to the child's status.

### Code to trace
- **fork-simple.c.** `printf("Hello there!\n")` runs before the fork, so it prints **once**. "The value of f is %d." prints **twice**, once with 0 (child) and once with the child's pid (parent), in nondeterministic order. Not in the notes: when stdout is redirected to a file, buffering can duplicate output from before the fork.
- **fork.c.** The child prints two lines. The parent prints "Parent executing...", calls waitpid, then prints "...Child returned 0.". The first lines can interleave, but the parent's last line is always last.
- **fork3.c.** "Hello from the parent." prints once, before the fork. The child sleeps 5 seconds, prints "Hello from the child!", and calls exit(0). The parent then prints "Hello from the parent!" and "Child status was: 0."
- **Counting processes.** The notes say there are **2^n processes after n fork invocations**. So `for (i=0;i<n;i++) fork();` gives 2^n processes in total (2^n − 1 created). `fork(); fork();` gives 4. When there are `if (pid == 0)` guards, trace each process separately.

### Fork bomb
A denial-of-service attack that calls fork repeatedly: there are 2^n processes after n calls, until the system crashes or can do no useful work. The defences are to limit (1) **the total processes per user** and (2) **the rate of spawning**. Don't try it on shared systems.

### Signals (introduction)
- **A signal indicates an event** (Ctrl-C) or an exception (division by zero, segfault). **Signals are interrupts with an integer ID.**
  - **Synchronous:** caused by the program's own execution (e.g. dividing by zero).
  - **Asynchronous:** from outside the process (Ctrl-C, or another process or thread).
- **Default handling.** The kernel's default handler may ignore the signal or terminate the process (e.g. on SIGSEGV). A process can instead handle a signal itself (e.g. to clean up on Ctrl-C). **Every signal must be handled, even if that means ignoring it.**

| Signal | Comment | Value | Default |
|---|---|---|---|
| SIGHUP | Hangup | 1 | Terminate |
| SIGINT | Ctrl-C | 2 | Terminate |
| SIGQUIT | Quit from keyboard | 3 | Terminate + dump |
| SIGILL | Illegal instruction | 4 | Terminate + dump |
| SIGKILL | Kill | 9 | Terminate |
| SIGSEGV | Segmentation fault | 11 | Terminate + dump |
| SIGTERM | Termination | 15 | Terminate |
| SIGCHLD | Child stopped or terminated | 20,17,18 | **Ignore** |
| SIGCONT | Continue if stopped | 19,18,25 | Continue |
| SIGSTOP | Stop | 18,20,24 | Stop |

  Several values are listed for some signals because they vary by implementation; use the names.
- **SIGKILL and SIGSTOP cannot be caught, blocked or ignored.**
- **From the shell:** `kill 24601` sends **SIGTERM** (the process can clean up); `kill -9` sends **SIGKILL**. Try gentler signals (SIGHUP, SIGINT) first.
- A signal is a form of IPC.

**Traps:** fork returns 0 in the child; output order isn't deterministic; code after a successful exec never runs (implied, not stated); a child doesn't have to exec; use WEXITSTATUS; SIGCHLD's default is Ignore; kill defaults to SIGTERM; SIGKILL and SIGSTOP are uncatchable.

---

## L06: Inter-Process Communication

**Overview.** Defines IPC; the four sync/async send/receive combinations; producer-consumer; the three approaches (file system, message passing, shared memory, the last mainly in the slides); signals as IPC (kill, raise, pending/blocked, disposition, handlers, reentrancy, sigprocmask, pause); and System V message queues.

### Concepts
- **IPC** is how two or more processes co-ordinate or exchange data.
  - **Communication** is the transfer of data between processes. The data is the **message**, passed from the **sender** to the **receiver**.
  - The processes must agree on the format (e.g. XML); that agreement is outside the OS.
  - Motivations: splitting a task into subtasks, multiple users editing the same data, modularity.
- **Synchronous vs asynchronous.**
  - Sync send: the sender blocks until the message is received.
  - Async send: the sender posts the message and continues.
  - Sync receive: the receiver blocks until a message arrives.
  - Async receive: the receiver is told nothing is available and continues.

| Combination | Behaviour |
|---|---|
| Sync send + sync receive | Both block |
| Sync send + async receive | The sender blocks; the receiver continues. **Very uncommon** |
| **Async send + sync receive** | **Most common**: the receiver usually needs the message to continue |
| Async send + async receive | Neither waits |

  With async receive, the receiver often sends back an **acknowledgement**, reversing the roles.
- **Producer-consumer.** The **producer** creates information that the **consumer** later uses, e.g. a database and a shell, or a client and server.
- **The 3 approaches:** file system, message passing, shared memory. None is optimal in every situation.
  - **File system.**
    - Messages are **persistent and survive a reboot** ([slides] "unlike shared memory").
    - It works when the sender and receiver know nothing about each other. The OS is still involved (file creation, manipulation, permissions).
    - With one shared file there is a **co-ordination** problem. The fix is **multiple files with unique IDs**, as in the co-op example: the producer drops XML files into `import/`, the consumer scans and imports them, and distinct names mean nothing is overwritten.
  - **Shared memory [slides].**
    - A region is designated as shared, and **the OS must be notified**. Normally a region belongs to exactly one process, and another process's access is an error the OS intervenes on.
    - The OS must know two processes reference it. If the first is reaped, the region is not free while the second still uses it.
    - After setup, access is ordinary memory access. **The kernel is involved only in setup and cleanup.**
    - **Risk:** one process can overwrite another's changes, so co-ordination is needed (a later topic).
    - [ref sheet] lists shmget/shmat/shmdt/shmctl/mmap/pipe, but these are not covered here.
  - **Message passing.**
    - An OS service with **send** and **receive** operations; messages are fixed or variable size.
    - **Direct communication [slides]:** each process must explicitly name the recipient or sender, so you need its identifier. This is not flexible.
    - **Indirect communication:** messages go to **mailboxes (queues) owned by the OS**, which are persistent and independent of any process.

### Signals as IPC
- **Signals carry no message body** (like a pager or a fire alarm); you must know in advance what a signal means.
  - Include `signal.h` and **use the names** rather than numbers, because high signal numbers differ between implementations.
- **`int kill(int pid, int signo);`** and **`int raise(int signo);`** return **0 on success and −1 on failure** (e.g. no such process). raise sends to the current process.
- **Finding a pid** is done by registration, e.g. mysql writes its pid (e.g. 1494) to `/var/run/mysqld/mysqld.pid`.
- **`kill` pid semantics:**
  - `pid > 0`: that process.
  - `pid == 0`: all processes in the caller's **process group**.
  - `pid == -1`: every process the caller may signal, **except init and the caller** (a broadcast).
  - `pid < -1`: every process whose process-group ID equals |pid|.
- **The null signal.** `kill(pid, 0)` sends nothing but checks whether the process exists; if not, errno is **ESRCH**. Its use is limited because:
  1. The process may exit after you check.
  2. **pids are reused**, so the number may now belong to a different process.
- **Generated, pending, delivered.** Between generation and delivery a signal is **pending**. It is delivered at the first opportunity, which may be immediate; a process can only deal with a signal while it is running.
- **Blocking signals.**
  - You can block any signal **except SIGKILL and SIGSTOP**. A blocked signal stays pending until unblocked, and blocking is meant to be temporary.
  - **If the same signal is sent several times while blocked, it may be delivered only once** (depends on the OS).
- **Disposition** is the action taken on delivery. There are 3 options: **ignore**, **run a handler**, or **run the default** (which undoes an earlier change). The lecture focuses on handlers.
- **Registering a handler:** `void (*signal(int signo, void (*handler)(int))) (int);`
  - The handler must **return void and take one int**, the signal number; one handler can therefore serve several signals.
  - `signal` returns a pointer to the old handler.
  - Usage: `void sig_handler(int signal_num) {...}` and `signal(SIGINT, sig_handler);`
  - **sigaction is out of scope.**
- **Handler diagram:**
  1. The signal is delivered at instruction m.
  2. **The kernel calls the handler on the process's behalf.**
  3. The handler code runs and returns.
  4. **The program resumes at the point of interruption** (m+1).
- **Reentrancy.** A handler runs between two instructions. If it interrupts malloc and calls malloc itself, memory management can be corrupted.
  - Only **reentrant** functions are allowed: functions that can be interrupted mid-execution, have another complete call run, then resume correctly.
  - **Avoid printf, malloc, free, and anything that might block** (e.g. a file read).
  - Look for functions marked **async-signal safe**.
- **`int sigprocmask(int how, const sigset_t *set, sigset_t *old_set);`**
  - `how` is **SIG_BLOCK** (add `set` to the mask), **SIG_UNBLOCK** (remove `set`) or **SIG_SETMASK** (replace the mask with `set`).
  - `old_set` is optional and receives the previous mask.
  - [ref sheet] Use `pthread_sigmask` in multithreaded programs.
- **Set helpers:**
  - `sigemptyset(&s)` empties the set.
  - `sigaddset(&s, sig)` adds a signal.
  - `sigfillset(&s)` adds all signals.
  - `sigdelset(&s, sig)` removes a signal.
  - `sigismember(&s, sig)` returns 1 if present, 0 if not.
- **Pattern:** `sigemptyset(&set); sigaddset(&set, SIGINT); sigprocmask(SIG_BLOCK, &set, &previous); /* SIGINT blocked */ sigprocmask(SIG_SETMASK, &previous, NULL);`
- **`int pause()`** suspends the program until a handler runs, and **always returns −1**.
- **signal.c.**
  - It declares `volatile int quit = 0;`; the handler just sets `quit = 1`.
  - main calls `signal(SIGINT, handle_it)` and then busy-waits on `while (quit == 0) {}`.
  - After Ctrl-C it prints "Time to die." and exits normally.
  - The handler only sets a flag and printf stays out of it, which follows the reentrancy rule. The notes don't explain `volatile`.

### Message queues
- **Limits.** The number of queues, messages per queue and message size depend on the implementation. When a queue is **full there are 3 choices:** block until space is available, overwrite older messages, or discard the current message.
- **1. Get a key.**
  - `key_t ftok(char *pathname, int proj);` (sys/ipc.h). **The file must exist**, because ftok uses its inode. `proj` lets one file produce several keys. There is a small, acceptable risk of duplicates.
  - Or use **`IPC_PRIVATE`**, which guarantees a unique key; use it for **parent/child** processes.
- **2. `int msgget(key_t key, int flag);`** returns the **queue ID**.
  - The flag is the UNIX permissions (e.g. 0600) OR'd with **IPC_CREAT** to create the queue.
  - Adding **IPC_EXCL** (`IPC_CREAT | IPC_EXCL`) makes the call fail if the queue already exists.
- **Message format:** `struct msgbuf { long mtype; char mtext[1]; };`
  - This does **not** limit messages to one character. **The first field must be a `long mtype`**, and anything can follow.
  - **mtype must be positive.** Example: a pirate_msgbuf with a nested struct.
- **3. `int msgsnd(int msqid, const void *ptr, size_t nbytes, int flag);`**
  - **nbytes excludes mtype.**
  - flag 0 means a blocking send (wait if the queue is full). **IPC_NOWAIT** returns an error instead.
- **4. `ssize_t msgrcv(int msqid, void *ptr, size_t nbytes, long type, int flag);`**
  - nbytes is the payload size, excluding mtype.
  - flag 0 blocks; IPC_NOWAIT returns an error if the queue is empty [slides].
  - **type == 0:** the first message of any type.
  - **type > 0:** the first message of exactly that type.
  - **type < 0:** the first message whose type is the **smallest value ≤ |type|**.
- **5. `int msgctl(int msqid, int command, struct msqid_ds *buf);`** with `IPC_RMID` and `NULL` **deletes the queue and all its messages immediately**. Other commands are out of scope.
- **Example (msgq.c):**
  - `struct msg { long mtype; int data; };` and `msgqid = msgget(IPC_PRIVATE, 0666 | IPC_CREAT);` are set up before the fork.
  - The parent sets mtype = 42 and data = 252, then calls `msgsnd(msgqid, &m, sizeof(int), 0)`.
  - The child calls `msgrcv(msgqid, &m2, sizeof(int), 42, 0)`, prints "Received 252!", then calls `msgctl(msgqid, IPC_RMID, NULL)`.
  - Points to notice: the queue is created before the fork; the size is `sizeof(int)`, not the whole struct; the receiver removes the queue.
  - Not stated in the notes: the parent never waits, so it may exit first, leaving the child an orphan adopted by init.

**Traps:** sizes exclude mtype; mtype > 0; msgrcv's negative type; IPC_CREAT|IPC_EXCL; ftok needs an existing file; IPC_RMID deletes queued messages; kill's pid cases; the null signal's race and pid reuse; reentrancy; SIGKILL and SIGSTOP can't be blocked; repeated blocked signals may merge; pause returns −1; async send + sync receive is the most common combination.

---

## L07: Sockets

**Overview.** Network communication as IPC. Covers datagrams vs streams; socket(); byte order (htonl, htons, ntohl, ntohs); sockaddr_in and ports; getaddrinfo; the client sequence (socket → connect); and the server sequence (socket → bind → listen → accept).

### Concepts
- **The network is needed** when processes are on different machines, and it also works on the same machine.
- **A socket** is the standard API for setting up a channel between two processes. There are two ways to communicate:
  - **Datagram ≈ a letter.** Messages may arrive **in any order**, may **get lost**, and are **unidirectional**. There is no connection, and the recipient may reply.
  - **Stream ≈ a phone call.** The other side must answer, a **connection** is established for two-way talk, and then someone hangs up.
- **A socket is handled like a file.** `socket()` returns an **int file descriptor**, and you close it with `close()`. There are different open calls (open, pipe, socket) because you must say what kind of thing to open, but one close, because the type is already known.

### `int socket(int domain, int type, int protocol)` (sys/socket.h)
- `domain`: **AF_INET** (IPv4) is the course's choice; IPv6 is the alternative.
- `type`: **SOCK_DGRAM** for datagrams, **SOCK_STREAM** for a bidirectional byte stream.
- `protocol`: **0 for the default**, which is **TCP/IP for a stream** and **UDP for a datagram**.

| | Stream (SOCK_STREAM) | Datagram (SOCK_DGRAM) |
|---|---|---|
| Default protocol | TCP/IP | UDP |
| Analogy | Phone call | Letter (or texting) |
| Connection | Yes (connect/accept) | None |
| Reliability | (Generally) reliable | Not reliable; packets may not arrive |
| Ordering | In order | Any order |
| Direction | Bidirectional | Unidirectional |
| Calls | send / recv | sendto / recvfrom (or send/recv after connect) |

### Byte order
- **Little-endian** stores bytes from smallest to largest (x86). **Big-endian** stores them largest to smallest (PowerPC is not little-endian).
- **Network protocols use big-endian.** Always convert, even on a big-endian host, for portability. The functions are in arpa/inet.h:
  - `uint32_t htonl(uint32_t)`: 4-byte host → network.
  - `uint16_t htons(uint16_t)`: 2-byte host → network.
  - `uint32_t ntohl(uint32_t)`: 4-byte network → host.
  - `uint16_t ntohs(uint16_t)`: 2-byte network → host.
- The types are explicitly sized because the conversion depends on the integer's size. **Ports use htons; IPv4 addresses use htonl.**

### Addresses
- **Filling in an address:**
  ```c
  struct sockaddr_in { sa_family_t sin_family; in_port_t sin_port; struct in_addr sin_addr; };
  addr.sin_family = AF_INET;
  addr.sin_port = htons(2520);
  addr.sin_addr.s_addr = htonl(INADDR_ANY);
  ```
- **IPv4 addresses** have the form XXX.XXX.XXX.XXX, each part 0–255 (e.g. 192.168.0.1). Names are translated to IPs, e.g. uwaterloo.ca → 129.97.208.23.
- **`INADDR_ANY`** means use any of the current computer's IP addresses.
- **Ports.** If the IP is a building's street address, the port is the apartment number.
  - **No two processes can use the same port at the same time.**
  - **Ports below 1024 are reserved** for system services (superuser only); the course always uses ports above 1024.
  - Well-known ports: **ssh = 22**, HTTP = 80.

### getaddrinfo (netdb.h)
- **`gethostbyname()` is deprecated**; use `getaddrinfo()`.
- **Signature:** `int getaddrinfo(const char *node, const char *service, const struct addrinfo *hints, struct addrinfo **res);`
  - `node` is a hostname or IP.
  - `service` is "http" or a port number. The lecturer **recommends an explicit port string such as "80"**.
  - `hints` restricts the kind of result. It is optional, and **NULL accepts the defaults**.
  - **It returns 0 on success.**
- **The result is a linked list** of addrinfo nodes. The address is in `ai_addr` (cast it to `sockaddr_in*` for IPv4), and the next node is in `ai_next`. Usually only the first is needed. **Free the list with `freeaddrinfo(res)`.**
- **For the local machine**, either fill in sockaddr_in by hand or pass node = NULL.
- **Hints:** `memset(&hints,0,sizeof hints); hints.ai_family = AF_INET; hints.ai_socktype = SOCK_STREAM; hints.ai_flags = AI_PASSIVE; /* fill in my IP */`
- [ref sheet] `struct addrinfo` fields: `ai_family` (AF_INET, AF_INET6, AF_UNSPEC), `ai_socktype`, `ai_protocol` (0), `ai_flags`, `ai_addr`, `ai_addrlen`, `ai_next`.

### Client: socket → connect
- **`int connect(int sockfd, struct sockaddr *addr, socklen_t len);`**
  - `len` is `sizeof` the struct, or **ai_addrlen** if it came from getaddrinfo.
  - It returns **0 on success**. Otherwise compare against man-page constants such as **ETIMEDOUT**, because specs don't always tie a specific number to an error.
- **Example:**
  ```c
  getaddrinfo("www.uwaterloo.ca", "80", &hints, &res);
  sockfd = socket(res->ai_family, res->ai_socktype, res->ai_protocol);
  status = connect(sockfd, res->ai_addr, res->ai_addrlen);
  ```
- **The client doesn't bind**; it doesn't care which outgoing port it uses.

### Server: socket → bind → listen → accept (phone analogy)
1. **bind** ("get a phone number"). `int bind(int sockfd, const struct sockaddr *addr, socklen_t addrlen)` claims a port (sshd binds 22). Cast the address: `bind(fd, (struct sockaddr*)&addr, sizeof(addr))`.
2. **listen** ("turn the phone on"). `int listen(int sockfd, int backlog);` marks a **bound** socket as ready.
   - The backlog is the maximum number of queued connections, usually limited to about 20.
   - **When the queue is full, further requests are rejected.**
3. **accept** ("press the green button"). `int accept(int sockfd, struct sockaddr *addr, socklen_t *len);`
   - Client info is filled into `addr` and `len`; pass **NULL, NULL** if you don't care. Note that **len is a pointer** here, unlike in connect and bind.
   - It **returns a NEW file descriptor** for talking to the client, and the original socket keeps accepting.
   - **It blocks if no requests are queued.** It is usually called in a loop.
4. **Talk, then close.** Communicate, then `close(newsockfd)`, and later `close(socketfd)`.

**Server skeleton:**
```c
socketfd = socket(AF_INET, SOCK_STREAM, 0);
bind(socketfd, (struct sockaddr*)&server_addr, sizeof(server_addr));
listen(socketfd, 5);
newsockfd = accept(socketfd, (struct sockaddr*)&client_addr, &client_addr_size);
/* communicate */
close(newsockfd);
close(socketfd);
```
- The client talks on its original fd; the server talks on the accepted fd.
- Boilerplate is typically wrapped in a helper such as `int connect_to(const char* host, const char* port);`.
- **Sequence diagram:** the server goes socket → bind → listen → accept (blocks). The client goes socket → connect. connect pairs with accept; then both sides send and recv, then close.

**Traps:** forgetting htons/htonl; the server uses the accepted fd; the client doesn't bind; ports below 1024 are reserved; listen needs a bound socket; accept blocks; accept's len is a pointer; getaddrinfo returns 0 on success and its list must be freed; protocol 0 means TCP or UDP depending on type.

---

## L08: Network Communication

**Overview.** Covers send and recv (partial sends, the sendall loop, recv returning 0), knowing when the other side has finished, serialization, sendto and recvfrom, and libcurl (global init and cleanup, easy handles, setopt, perform, strerror, read and write callbacks, a POST example).

### send and recv
- **Roles.** Either side can send or receive. Deciding whose turn it is, and what the data means, is up to the client and server.
- **`int send(int sockfd, const void* msg, int length, int flags);`**
  - sockfd comes from `socket()` on the client or from **`accept()`** on the server. flags is 0.
  - It returns the **number of bytes sent**, or **−1 on error** (check errno).
  - **It may send fewer bytes than `length`.** There is a per-call limit of about 1 KB, but "you can't memorize a number" that holds on every system; you must send the rest yourself.
  - Networks fail more often than malloc, so check the return value.
  - Example: `int len = strnlen(msg, 13); int sent = send(sockfd, msg, len, 0);`
- **sendall:**
  ```c
  int sendall(int socket, char *buf, int *len) {
    int total = 0, bytesleft = *len, n;
    while (total < *len) {
      n = send(socket, buf + total, bytesleft, 0);
      if (n == -1) break;
      total += n; bytesleft -= n;
    }
    *len = total;              /* bytes actually sent, returned via the pointer */
    return n == -1 ? -1 : 0;
  }
  ```
- **`int recv(int sockfd, void *buffer, int length, int flags);`**
  - `length` is the maximum buffer size; flags is 0.
  - It returns the **number of bytes read**. **−1 means an error** (check errno). **0 means the other side hung up** (closed the socket), so stop waiting.
- **Knowing when the sender has finished** (like "over" on a walkie-talkie):
  1. A pre-defined length.
  2. A length negotiated in the protocol at the start of communication.
  3. Waiting for the other side to close the connection.
- **Structs and serialization.** You can receive straight into a struct only if the network representation exactly matches your struct. It is better to **serialize**: convert the data to bytes for sending or storage, then **deserialize** to rebuild it. This needs no shared format or architecture. Use a library such as **protobuf-c** rather than writing your own.
- **When done, `close()` the socket.**

### Datagrams
- **The calls:**
  ```c
  int sendto(int sockfd, const void* msg, int length, unsigned int flags, const struct sockaddr* to, socklen_t tolength);
  int recvfrom(int sockfd, void* buffer, int length, unsigned int flags, struct sockaddr* from, int* fromlength);
  ```
- **With no connection, every send names its destination and every receive reports its source.** sendto can also send less than requested.
- **Calling `connect()` on a datagram socket** lets you use plain send and recv without supplying addresses, but **it is still UDP**.
- L09 is an in-class socket exercise.

### libcurl (client-side only)
- **What it is.** A network transfer library that supports many protocols. It is **only for clients, not servers**. There is also a command-line tool, but the course uses the library.
- **Web services.** Servers expose **endpoints** over HTTP, often following **REST** (REpresentational State Transfer). You could send `"GET / HTTP/1.0\r\n"` over a socket by hand, but curl does it for you.
- **Setup.** `#include <curl/curl.h>`; if it is missing, install libcurl-dev.
- **Types.** **`CURL*`** is the **handle**; initialize it before use and clean it up afterwards. **`CURLcode`** is an enum for results; always check it.
- **Lifecycle, in order:**
  1. **`curl_global_init(CURL_GLOBAL_DEFAULT)`** brackets all network code.
     - If you forget it, `curl_easy_init` calls it for you, but that is **dangerous, because calling it more than once is a problem**.
     - It returns a CURLcode; check for CURLE_OK.
  2. **`curl = curl_easy_init()`** returns **NULL on failure**, which is why it is tested with `if (curl)`.
     - "easy" isn't the opposite of a "hard" interface; the other one is **"multi"**, covered later.
  3. **`curl_easy_setopt(curl, CURLOPT_URL, "https://example.com/")`**. **The URL is the only mandatory option**; there are about 200 options.
  4. **`res = curl_easy_perform(curl)`** actually does the transfer.
  5. **If `res != CURLE_OK`**, `curl_easy_strerror(res)` gives a readable message (easier than looking up errno).
  6. **`curl_easy_cleanup(curl)`** frees the handle.
     - A handle **can be reused**, possibly after updating its options.
     - **`curl_easy_reset`** clears all options.
  7. **`curl_global_cleanup()`** comes last.
- **Callbacks** ("when you're finished, call me back") are your functions, which the handle calls at the right time.
  - The **read callback** is for **uploading** to the server (e.g. POST).
  - The **write callback** is for **receiving** from the server (e.g. GET).
  - You can set either or both, per handle.
  - **Trap: the names are from curl's point of view.** curl reads your data to upload it, and writes received data out to you.
- **Write callback:** `size_t write_callback(char *ptr, size_t size, size_t nmemb, void *userdata);`
  - `ptr` points to the received data and `nmemb` is its size. **`size` is always 1** (the docs don't say why).
  - `userdata` is your own pointer, e.g. a file name or a FILE*.
  - **It must return the number of bytes processed. If that isn't `nmemb`, curl treats it as a write error.**
- **Read callback:** `size_t read_callback(char *buffer, size_t size, size_t nitems, void *inputdata);`
  - Fill `buffer` with at most **size × nitems** bytes, and return the number of bytes written into it.
  - It may be called for several chunks. **Returning 0 signals EOF** (no more data to upload).
- **Registering callbacks:**
  - `curl_easy_setopt(h, CURLOPT_READFUNCTION, read_callback);` and `curl_easy_setopt(h, CURLOPT_READDATA, ptr);`
  - `curl_easy_setopt(h, CURLOPT_WRITEFUNCTION, write_callback);` and `curl_easy_setopt(h, CURLOPT_WRITEDATA, ptr);`
- **POST example.**
  - `struct data { char *readptr; size_t sizeleft; }` tracks progress through a long Lorem ipsum string.
  - **The read callback:** compute `buffer_size = size * nmemb`. If `sizeleft > 0`, memcpy `min(sizeleft, buffer_size)` bytes, advance `readptr`, decrease `sizeleft`, and return the amount copied. Otherwise return 0.
  - **main:**
    - global_init (checked), then easy_init.
    - Set the URL and **`CURLOPT_POST, 1L` (the default is GET)**.
    - Register `CURLOPT_READFUNCTION` and `CURLOPT_READDATA` (d).
    - Perform and check, then easy_cleanup, `free(d)`, global_cleanup.
- **curl.c (a GET written to a file).**
  - The write callback is `cbfunction`, which returns `fwrite(ptr, size, nmemb, (FILE*)arg)`. fwrite returns the item count, which equals the byte count because size is 1.
  - `CURLOPT_WRITEFUNCTION` is set to `cbfunction`, and `CURLOPT_WRITEDATA` to a FILE* opened with "w+".
  - Not stated in the notes: the example skips curl_easy_cleanup, fclose and error checks.
- **[ref sheet] setopt options:**
  - CURLOPT_URL takes a char array.
  - The WRITE/READ FUNCTION options take a function pointer; the WRITE/READ DATA options take a void*.
  - PUT, POST, HTTPGET (the default), HEADER and VERBOSE take `1L`.
  - PRIVATE takes a void*.
  - The sheet also lists curl_easy_getinfo (CURLINFO_RESPONSE_CODE) and the multi interface, which come later.

**Traps:** send can be partial, so loop; recv returning 0 means the peer hung up, not an error; the server sends on the accepted fd; serialize rather than receiving raw into structs; connect on UDP is still UDP; call global_init only once; easy_init returns NULL on failure; the URL is mandatory; the default request is GET; the write callback must return nmemb; the read callback returns 0 at EOF; size is always 1; read = upload, write = download; curl is client-only.

---

## Cross-lecture: blocking vs non-blocking

| Call | Blocks? | Non-blocking option in the notes |
|---|---|---|
| wait / waitpid(…, 0) | Until a child terminates | None covered |
| pause() | Until a signal handler runs; always returns −1 | — |
| msgsnd(…, 0) | When the queue is full | IPC_NOWAIT returns an error |
| msgrcv(…, 0) | When there is no matching message | IPC_NOWAIT returns an error |
| accept | When no connection is pending | — |
| recv / read | Waits for data (implied) | recv returning 0 means the peer closed |
| Sync / async messaging | Sync blocks; async continues | Most common: async send + sync receive |

## Cross-lecture: every acquire needs a release
- malloc → free
- fopen → fclose
- open / socket → close
- getaddrinfo → freeaddrinfo
- msgget → msgctl(IPC_RMID)
- curl_easy_init → curl_easy_cleanup
- curl_global_init → curl_global_cleanup
- fork → wait / waitpid. Otherwise the child is a zombie until reaped; orphans are reaped by init.

---

## L09 — Pipes and Shared Memory

**Overview.** Covers IPC on the same system beyond signals and the network. Topics: UNIX pipes (a bridge between message passing and shared memory), named pipes (FIFOs), System V shared memory (shmget/shmat/shmdt/shmctl) and memory-mapped files (mmap) used as shared memory.

### UNIX pipes
- A **pipe** connects a producer and a consumer. The producer writes into one end and the consumer reads from the other. Pipes are **unidirectional**, so two-way communication needs **two pipes**.
- `pipe( int fileDescriptors[] )`: **fileDescriptors[0] = read end, fileDescriptors[1] = write end.** It returns -1 on failure (`if (pipe(fd) == -1)`). UNIX treats a pipe as a file ("everything is a file") even though it lives in memory.
- Internally the pipe is a block of main memory used as a **circular queue**. Entries are fixed size, usually one character. The sender may write in chunks, but the receiver gets one character at a time. So the end of a message must be marked, either by a **termination character** (line feed or null) or by an **explicit length at the start**.
- An ordinary pipe exists only while the processes communicate. It depends on file descriptors, so it **needs a parent–child relationship**.
- **Named pipe (FIFO):**
  - Has a name on disk, but the data stays in memory.
  - Any process can use it, and it **persists after its creator ends**.
  - It **can be bidirectional, but only one direction at a time**. Concurrent two-way traffic still needs a second pipe.
  - Created with **`mkfifo`**, then used with open/read/write/close.
- Shell example: `cat fork.c | less`.

Pipe code (parent sends "Greetings" to the child; BUFFER_SIZE 25, READ_END 0, WRITE_END 1):
```c
if (pipe(fd) == -1) { fprintf(stderr,"Pipe failed"); return 1; }
pid = fork();
if (pid < 0) { fprintf(stderr, "Fork Failed"); return 1; }
if (pid > 0) { close(fd[READ_END]);
  write(fd[WRITE_END], write_msg, strlen(write_msg));
  close(fd[WRITE_END]);
} else { close(fd[WRITE_END]);
  read(fd[READ_END], read_msg, BUFFER_SIZE);
  printf("read %s",read_msg);
  close(fd[READ_END]); }
```
- **Gotcha:** some runs print a random character after "Greetings". `strlen` doesn't send the null terminator, and `read_msg` is never initialised. **Fix: memset read_msg to 0.** In pipe.c the memset line is commented out to show the bug, and BUFFER_SIZE is 10 there.
- Each process **closes the end it does not use**.

### Shared memory (System V)
- A region designated as shared, which several processes can read and write.
- **The OS must be told.** Normally a process's memory belongs to that owner only, and another process accessing it is an error. The OS must also know the region has two users, so it isn't freed when the first one is reaped.
- After setup, accesses are **ordinary memory accesses**. The **kernel is only involved in setup and cleanup**.
- The shared block is drawn between process A and process B, but it can be anywhere. It tends to sit in the creating process's block.
- Risk: one process can overwrite another's changes, so co-ordination is needed later.
- Key: `IPC_PRIVATE` or `key_t ftok( char *pathname, int proj )` from sys/ipc.h. The same ftok inputs give the same key.

```c
int   shmget( key_t key, size_t size, int shmflg );
void* shmat( int shmid, const void* shmaddr, int shmflg );
int   shmdt( const void* shmaddr );
int   shmctl( int shmid, int cmd, struct shmid_ds *buf );
```
- **Workflow:**
  1. shmget (create)
  2. shmat (attach)
  3. use the memory
  4. shmdt (detach; happens automatically at process end)
  5. shmctl with IPC_RMID (delete). Only **one process** does this, after all others have detached.
- **shmget:**
  - Arguments: key, size in bytes, and permission flags (e.g. 0600) OR'd with `IPC_CREAT` (create if missing) and/or `IPC_EXCL` (with create, **fail if it already exists**).
  - **Returns the integer segment ID.**
- **shmat:**
  - Arguments: the ID; an address, which should **always be NULL** (otherwise it may fail on other machines or at other times); and flags.
  - Flag `SHM_RDONLY` makes the segment read-only. A write then causes a **segfault**.
  - **Returns a plain C pointer**, which you use like any other memory with no read/write calls.
- A child **inherits attached segments across fork**. shm.c attaches before the fork; the notes' version attaches in each branch.
- **shmdt takes the pointer returned by shmat, not the ID.**
- **shmctl:** `shmctl(shmid, IPC_RMID, NULL)`, with NULL as the last argument for deletion.
  - It does **not delete immediately**. The segment survives while anything is still attached, like a removed but still-open file.
  - Linux lets you attach to a segment marked for deletion, but this isn't portable, so don't.
- Security: you can only attach to your own processes' segments or ones the permission bits allow. A process run by j999doe can only attach to segments from other j999doe processes. Changing ownership via shmctl is out of scope.

Example (child sends a message to the parent):
```c
int shmid = shmget( IPC_PRIVATE, 32, IPC_CREAT | 0666 );
int pid = fork();
if ( pid > 0 ) { waitpid( pid, NULL, 0 );
    void* mem = shmat( shmid, NULL, 0 );
    printf("The message the parent received from the child is %s.\n", (char*) mem );
    shmdt( mem ); shmctl( shmid, IPC_RMID, NULL );
} else if ( pid == 0 ) { void* mem = shmat( shmid, NULL, 0 );
    memset( mem, 0, 32 ); sprintf( mem, "Hello World" ); shmdt( mem ); }
```

### mmap
```c
void* mmap( void* address, size_t length, int protection, int flag, int fd, off_t offset );
int mprotect( void* address, size_t length, int prot );
int msync( void* address, size_t length, int flags );
int munmap( void* address, size_t length );
```
- mmap maps a file into memory, so file reads and writes become memory accesses. It can also be used for IPC.
- Arguments: address (NULL), length, protection, flag, fd, offset. **Returns a pointer to the start of the mapped area.**
- **Protection flags:** `PROT_NONE`, `PROT_READ`, `PROT_WRITE`, `PROT_EXEC`, OR'd together.
  - They **must match the open() mode**: you can't open read-only and then map writable.
  - `PROT_NONE` makes any access a segfault. Its use is **guard regions** at the ends of a region.
- **Mapping flags:**
  - **MAP_PRIVATE**: changes are not visible to others and not written to the file. For working on a file yourself.
  - **MAP_SHARED**: changes are visible to others and written to the file, though maybe not instantly. Use this for IPC.
- **mprotect** changes the protection.
- **msync** with `MS_SYNC` is a blocking flush. Shared changes aren't written immediately (for performance), so processes may disagree about the file's contents until then. msync **does nothing for private mappings**.
- **munmap** is automatic at exit, but it's polite to unmap early.

Example: the child overwrites example.txt ("This is sample text.") with "It is now Overwritten":
```c
int fd = open( "example.txt", O_RDWR );
struct stat st; stat( "example.txt", &st ); ssize_t size = st.st_size;
void* mapped = mmap( NULL, size, PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0 );
int pid = fork();
if ( pid > 0 ) { waitpid( pid, NULL, 0 ); printf("The new content of the file is: %s.\n", (char*) mapped); munmap( mapped, size );
} else if ( pid == 0 ) { memset( mapped, 0, size ); sprintf( mapped, "It is now Overwritten");
   msync( mapped, size, MS_SYNC ); munmap( mapped, size ); }
close( fd );
```
- **Flaw:** writing fewer bytes than the original looks odd. **The mapped size can't change**, so the file can't grow. Linux has `mremap`, but it is **not portable**. A good fit is sorting an array, since the output is the same size as the input and the work can be shared.

### L09 traps
- fd[0] is read and fd[1] is write.
- Pipes are unidirectional.
- Ordinary pipes need a parent–child relationship.
- Named pipes persist and are half-duplex.
- shmat's address should be NULL.
- shmdt takes the pointer, not the ID.
- IPC_RMID is deferred until everything detaches.
- IPC_EXCL only matters together with IPC_CREAT.
- mmap protection must match the open mode.
- msync is a no-op for private mappings.

---
## L10 — Threads

**Overview.** Threads vs processes, what each thread owns vs shares, why threads help and where they hurt, the five-state model, and the pthread API (create/exit/join/detach and others) with return-value collection.

### Definitions
- A process has three components: **an executable program, the data created or needed by the program, and the execution context** (open files, allocated resources). It has at least one thread.
- **Thread** is short for **Thread of Execution**: "a sequence of executable commands that can be scheduled to run on the CPU". It has state (where it is in that sequence) and local variables.
- A **multithreaded program** uses more than one thread at least some of the time.
  - It starts with the main thread, and threads can be created or destroyed dynamically.
  - Threads may be persistent or may handle one background task.
  - The slides say there is **no mandatory hierarchy**: threads can create threads (peers).
- **Each thread has its own:**
  1. execution state (running/ready/blocked…)
  2. saved context when not running
  3. execution stack
  4. local variables
  5. access to the process's memory and resources, **shared by all threads** in that process
- If one thread opens a file, the other threads in the process can use it.
- Diagram: single-threaded vs multithreaded process. Code, data and files are shared; registers and stack are per thread.

### Motivation (mainly performance)
1. Creating a thread is **about 10× faster** than creating a process.
2. Terminating a thread is faster than terminating a process.
3. Switching threads is faster. On **Solaris a process switch is about 5× slower**.
4. Threads communicate through shared memory without IPC, which can be very expensive.
5. Responsiveness: the UI keeps working while an upload runs, instead of showing "(Not Responding)".

Four common uses:
- **Foreground and Background Work**
- **Asynchronous processing** (e.g. autosave and "recovered" documents)
- **Speed of Execution** (another thread runs while one is blocked, and multiple cores get used)
- **Modular Structure** (each thread has a "job")

### Drawbacks
- **No protection between threads**, so one thread can corrupt another's memory.
- An error in one thread (division by zero, segfault) can **terminate the whole process**. Separate processes would be unaffected.

### Thread states — five-state model
Threads use the five-state model, not the seven-state one, because we don't care *why* a thread is blocked. The states are **New, Ready, Running, Blocked, Terminated**.

Transitions (from L04):

| Transition | From → To | Meaning |
|---|---|---|
| Create | → New | thread is created |
| Admit | New → Ready | |
| Dispatch | Ready → Running | |
| Suspend | Running → Ready | timeout / time slice |
| Block | Running → Blocked | waits for an unavailable resource |
| Unblock | Blocked → Ready | |
| Exit | Running → Terminated | |
| Reap | — | return value collected |

**Any state can go to Terminated** (not drawn). **When a process terminates, all its threads terminate.**

### pthreads (POSIX IEEE 1003.1c, about 100 functions; compile with -pthread)
| Function | What it does |
|---|---|
| pthread_create | like fork |
| pthread_exit | like exit |
| pthread_join | like wait. **It is an error to join an already-joined thread.** |
| pthread_detach | makes a thread unjoinable |
| pthread_yield | releases the CPU |
| pthread_attr_init / pthread_attr_destroy | the attributes (e.g. priority). Destroy does **not** terminate threads |
| pthread_cancel | sends cancellation; asynchronous or deferred per the attributes |
| pthread_testcancel | if cancelled, terminates the caller |

```c
pthread_create( pthread_t *thread, const pthread_attr_t * attr, void *(*start_routine)( void * ), void *arg );
```
- `thread` is filled in. `attr` may be NULL for defaults.
- The start routine takes one void* and returns void*, e.g. `void* do_something( void* start_params )`.
- **No guarantee which thread runs next** after creation.
- For multiple arguments, pass an array or a struct and cast inside: `parameters_t *arguments = (parameters_t*) void_arg;`. The caller must know the expected type.
- **Default is joinable.** Joining twice is a logical error, and so is joining a detached thread. Create the thread detached or call pthread_detach.

**Termination:**
- To return a value, the thread must exit.
- `return NULL;` is equivalent to pthread_exit(NULL), and a normal return still ends the thread.
- A thread can also end through cancellation; a deferred thread cleans itself up.
- It ends indirectly if the process ends, or **if main finishes without calling pthread_exit**, which kills the unjoined threads.
- If main ends with `pthread_exit`, it **waits for the spawned threads**.

```c
pthread_join( pthread_t thread, void** retval );   /* retval = address of a void* ; NULL if unwanted */
```
pthread.c:
```c
void * run( void * argument ) { char* a = (char*) argument;
  printf("Provided argument is %s!\n", a);
  int * return_val = malloc( sizeof( int )); *return_val = 99;
  pthread_exit( return_val ); }               /* heap, not a local */
int main( int argc, char** argv ) { if (argc != 2) { printf("Invalid args.\n"); return -1; }
  pthread_t t; void* vr;
  pthread_create( &t, NULL, run, argv[1] ); pthread_join( t, &vr );
  int* r = (int*) vr; printf("The other thread returned %d.\n", *r);
  free( vr ); pthread_exit( 0 ); }
```

**Code examples:**
- **workers.c** searches a 30-element array with NUM_CPUS 4 threads.
  - Each thread gets a malloc'd `parameter_t{startIndex,endIndex,searchValue}`; main mallocs it and the thread frees it.
  - The last thread uses end = ARRAY_SIZE.
  - Each thread mallocs `result` (-1 if not found) and does `return result;`.
  - **free(returnValue) is commented out, so memory leaks.**
- **pthread5.c**: each thread mallocs `local` and returns it, and main sums and frees the results. This avoids the shared-sum race. **Bug: malloc doesn't zero memory, so `*local` starts uninitialised.**

### L10 traps
- Know what is per-thread and what is shared.
- Joining twice, or joining a detached thread, is an error. Threads are joinable by default.
- main returning instead of calling pthread_exit kills the other threads.
- Return values must be on the heap, and join takes a void**.
- One thread's error can kill the whole process.

---
## L11 — Threads and Concurrency

**Overview.** Cancellation (asynchronous vs deferred, cancellation points, cleanup handlers), passing data through shared globals and attributes, the 3-thread race on `sum`, uniprocessor vs multicore, time slicing, speedup, and Amdahl's Law with the 5 s example.

### Cancellation
- The thread being cancelled is the **target**. There are two types:
  - **Asynchronous Cancellation:** one thread **immediately** terminates the target.
  - **Deferred Cancellation:** the target is informed and **is responsible for checking regularly**, so it can clean itself up properly.
- `pthread_setcanceltype( int type, int *oldtype )` takes `PTHREAD_CANCEL_DEFERRED` or `PTHREAD_CANCEL_ASYNCHRONOUS`; oldtype receives the previous type. The type can also be set through attributes before creation.
- **The default is deferred.**
  - `pthread_cancel(thread)` takes one parameter.
  - `pthread_testcancel()` takes none.
- Why choose deferred: disorderly termination may leave resources unreclaimed, so they look in use and are denied to others.
- Good practice: call testcancel at the start or end of each loop iteration. If cancelled, clean up files and connections, then pthread_exit. Never checking is possible but poor practice.
- **Cancellation points** are functions where POSIX requires an implicit check. Many more are "potential" cancellation points, so check the spec.

Cleanup handlers:
```c
pthread_cleanup_push( void (*routine)(void*), void *argument ); /* Register cleanup handler, with argument */
pthread_cleanup_pop( int execute ); /* Run if execute is non-zero */
```
- Push and pop must be **paired at the same brace level**.
- The handler runs if the thread is cancelled. If execution reaches pop, it runs only when `execute` is non-zero.
```c
void cleanup( void* mem ) { free( mem ); }
void* do_work( void* argument ) {
  struct job * j = malloc( sizeof( struct job ) );
  pthread_cleanup_push( cleanup, j );
  /* work */
  free( j );
  pthread_cleanup_pop( 0 ); /* Don't run */
  pthread_exit( NULL ); }
```
Without the handler, asynchronous cancellation during the work leaks `j`. A shortcut is to drop `free(j)` and use `pop(1)`.

### Sharing via a global plus attributes
- main does `pthread_attr_init(&attr)`, `pthread_create(&tid,&attr,runner,argv[1])`, `pthread_join(tid,NULL)`, prints `sum`, `pthread_attr_destroy(&attr)`, then `pthread_exit(NULL)`.
- runner sets `sum = 0` and does `sum += i` for i = 1..upper.
- **The join is the co-ordination.** Without it, main prints too early.

### "Count to 10" race (pthread4.c)
- Three threads all do `sum += i` on the same global, then main joins all three.
- Small inputs work. **Large inputs give strange, inconsistent results** because the threads modify `sum` at the same time.

### Hardware and concurrency
- **Uniprocessor**: one general-purpose processor. Special-purpose processors such as RAID controllers or GPUs don't count.
- Multicore gives *possible* speedup, **not guaranteed**.
- **Core** = logical processing unit. **CPU** may mean a physical chip with one or more cores. The OS doesn't care how cores are packaged.
- One single-threaded process uses at most one core.
- **Time slicing**: with more threads than cores, the CPU switches, e.g. 20 ms each, so they look parallel. The diagrams show T1–T4 on one core, then on two cores (time slicing is still needed there).

### Speedup
- **Fully parallelizable**: painting an apartment takes 12 h with 1 person, 6 h with 2, 4 h with 3 and 3 h with 4. 720 painters would take 1 min in theory, but they won't fit.
- **Partially parallelizable**: two chefs take 75% of the time (the sauce waits for the chicken).
- **Not parallelizable**: putting a steak in five ovens doesn't cook it in one minute.
- **Worked example:**
  - The task takes **5 s**, with **400 ms** of serial init and recombination.
  - The loop takes 4.6 s on 1 CPU and 2.3 s on 2.
  - Total on 2 CPUs: 2.3 + 0.4 = **2.7 s**, a time reduction of **about 46%**.

**Amdahl's Law**, with S = serial fraction and N = number of cores:

  **speedup ≤ 1 / ( S + (1−S)/N )**

- As N → ∞, speedup → **1/S**.
- A fully serial task (S = 1) gives 1/(1+0) = 1, i.e. no speedup.
- In the example, S = 0.4/5 = 0.08 and T = 0.4 + 4.6/N:

| Processors | Run time (s) |
|---|---|
| 1 | 5 |
| 2 | 2.7 |
| 4 | 1.55 |
| 8 | 0.975 |
| 16 | 0.6875 |
| 32 | 0.54375 |
| 64 | 0.471875 |
| 128 | 0.4359375 |

- Returns diminish, and run time converges on **0.4 s**.
- The maximum speedup is **5/0.4 ≈ 12.5**, which can never actually be reached (it needs infinite processors).
- From L12: critical sections increase S, so keep them short.
- **Merge sort:** many threads sort subarrays and one thread merges (the merge must wait).

### L11 traps
- The default cancel type is deferred.
- Asynchronous cancellation can leak resources.
- Push and pop must be paired; know pop(0) vs pop(1).
- Amdahl's Law computations and the 1/S limit.
- More cores do not guarantee a speedup.

---
## L12 — Concurrency: Synchronization and Atomicity

**Overview.** Synchronization (serialization and mutual exclusion), sequential vs concurrent events, nondeterminism and Heisenbugs, atomicity (`count++`), critical sections, the failed flag attempts, disabling interrupts, and Test-and-Set with busy-waiting.

### Definitions
- **Concurrency**: more than one thread or process is making progress.
- **Parallelism**: more than one is actually executing in the same instant (multicore).
- The OS, not the programmer, decides when threads switch.
- **Synchronization**: some relationship between events (before, during, after).
- **Serialization**: Event A must happen before Event B (e.g. merge after sort).
- **Mutual exclusion**: Events C and D must not happen at the same time.
- **Alice and Bob** (Springfield Nuclear Power Plant, Sector 7G): Alice can't leave until Bob calls on arrival. This is serialization through messages.
- **Sequential**: the order is known.
- **Concurrent** (strict definition): "two events are concurrent if we cannot tell by looking at the program which will happen first". It does **not** mean they happen at the same time (compare Alice's and Bob's lunches).
- **Nondeterminism**: the order changes between runs ("12" vs "21").
- **Heisenbug**: the harder you look for it, the less often it occurs.

### x example
```
Thread A: A1. x = 5   A2. print x
Thread B: B1. x = 7
```
- Possible: 5 printed and final value 5; 7 printed and final 7; 5 printed and final 7.
- **Impossible: 7 printed and final 5.**
- **Interrupts alone are enough** to cause concurrency problems, without multiple threads.

### Atomicity
- `count++` is three steps: read (4), add (5), write (5).
- Suppose the reset interrupt arrives between the add and the write. The handler writes 0, then the resumed thread writes 5, so the reset is lost. The correct result would be 0 or 1.
  - Interrupt before the read: the result is 1.
  - Interrupt after the write: the result is 0.
- **Atomic** means indivisible (Greek *atomos*). Assume many operations are not atomic.
- Serialization doesn't work here because both orders are valid. You need **mutual exclusion (mutex)**: no order is enforced, but the two operations are never simultaneous.

### Critical section
- "A section of code that should be accessed by a maximum of one thread at a time." Mutual exclusion keeps at most one thread inside, but it can't solve the problem by keeping every thread out.
- Identifying critical sections is the **programmer's responsibility**; careful inspection is the best tool.
- Keep them **as short as possible but enclosing all shared-data accesses**. They raise S in Amdahl's Law.
- A program can have several independently protected critical sections.

### Flag attempts and why each fails
1. **Strict alternation** with `turn`:
   - A: `while(turn != 0){}` CS; `turn = 1;`
   - B: `while(turn != 1){}` CS; `turn = 0;`
   - It forces A, B, A, B… If A needs to run more often, or **B terminates, A is stuck forever**.
2. **Single `busy` flag**:
   - `while(busy == true){} busy = true; CS; busy = false;`
   - The read and the write are separate steps. A switch between them lets **both threads into the critical section**.
3. **Flag array**:
   - A: `flag[0]=true; while(flag[1]){} CS; flag[0]=false;` and B is symmetric.
   - If A1 runs, then a switch, then B1, **both threads are stuck forever**. Mutual exclusion holds, but keeping everyone out is unacceptable.
4. **Disabling interrupts**:
   - Crude: the system can't respond to events (fire alarm, incoming missile).
   - An error inside the critical section leaves the system stuck.
   - **It is insufficient with multiple processors.**

### Test-and-Set
- A single-instruction-cycle, uninterruptible, **atomic read and write**. Its functional description (not the real implementation):
```c
bool test_and_set( int* i ) {
  if ( *i == 0 ) { *i = 1; return true; } else { return false; } }
```
- Usage, identical in both threads, with `busy` initialised to 0:
```c
while ( !test_and_set( &busy ) ) { /* Wait for my turn */ }
/* critical section */
busy = 0;
```
- It gives mutual exclusion **without the risk of everyone getting stuck**, but it is **busy-waiting** ("are we there yet?") and wastes CPU.
- Adding a sleep helps. The better fix is message-based mutual exclusion (semaphores).

### L12 traps
- Concurrent does not mean simultaneous.
- Know the impossible x outcome.
- Interrupts alone can cause races.
- Each flag attempt fails in its own way.
- Disabling interrupts fails on multiprocessors.
- Test-and-set busy-waits.

---
## L13 — Semaphores

**Overview.** The criteria for a good mutual-exclusion solution, Dijkstra's semaphore (binary, then counting), wait/post semantics, the mutex, the linked-list race, and the sem_* API.

### Six criteria
1. Mutual exclusion must apply (rules out most flag attempts).
2. A thread halted outside the critical section must not interfere with others (strict alternation fails this, even with Test-and-Set).
3. A thread needing the critical section must not be delayed indefinitely (the all-stuck flag array fails; starvation fails too).
4. If no thread is in the critical section, a requester enters right away.
5. No assumptions about what threads do or how many processors there are.
6. A thread stays in the critical section for finite time only (an assumption; there must be a way to signal leaving).

### Motivation (Alice and Charlie at lunch)
- **Call constantly:** busy-waiting.
- **Call every 15 minutes:** sleeping. If A sleeps 2000 ms but B finishes in 20 ms, **1980 ms is wasted**.
- **Leave a voicemail asking for a callback:** call-when-finished, which is the **semaphore**.

### Semaphore
- Introduced by **Dijkstra in 1965**.
- `wait` = **P** (*proberen*, "to test"). `post` = **V** (*verhogen*, "to raise/increment"), also called `signal`.
- A **binary semaphore** has values 0 and 1 and may be initialised to either.
- **wait:** if the value is 1, set it to 0 and proceed. If it is 0, the **OS blocks** the caller. This is "decrementing".
- **post:** if the value is 1, do nothing. If it is 0 and a thread is blocked, unblock it. Otherwise set it to 1. This is "incrementing".
- **Washroom key analogy:** you get the key if it's free; otherwise you wait. A returned key goes to the first person in line, or back behind the counter.
- **The OS is required**, because it knows not to schedule blocked threads.
- **You can't check the value**, so you don't know whether wait will block.
- **On post, you don't know if anyone is waiting.** After a post, A, B, both, or an unrelated thread may run.
- **Bad behaviour:** thread C posts before waiting and sneaks into the critical section while A or B is inside. It isn't foolproof (the scheduler decides), but it causes havoc, and it can happen through a plain bug.
- **Mutex** (**mut**ual **ex**clusion): a binary semaphore where **only the thread that called wait may post**. It costs a little bookkeeping.

### Linked-list race
- `push_front` does: malloc tmp; tmp->element=obj; tmp->next=head; head=tmp; `if(size==0) tail=tmp;` then `++size`.
- Thread 1 adds A and is switched out **just before ++size**. Head and tail point to A, but size is still 0.
- Thread 2 adds B, sees size==0, and sets **tail = B**.
- Thread 1 resumes and increments size. Now **head and tail both point to B** even though A is in the list. This is an **inconsistent state**.
- Consequences: A gets lost (memory leak), or tail points to a freed B (segfault or invalid access).

### Counting semaphore
- Initialised to any integer. wait decrements and post increments.
- If wait makes the value **negative**, the caller blocks. For example, with initial value 5 and current value 2, wait doesn't block.
- The slides note that some OSes make no binary/counting distinction.
- **UNIX semaphores are always general:**
```c
sem_init( sem_t* semaphore, int shared, int initial_value);
sem_destroy( sem_t* semaphore )
sem_wait( sem_t* semaphore )
sem_post( sem_t* semaphore )
```
- `shared` is **1 if shared between processes** (e.g. in shared memory) and **0 otherwise**.
- **The initial value is critical.** A wrong value means the program gets stuck or loses mutual exclusion.

Fixed list: add `sem_t sem;` to the struct and call `sem_init( &( list->sem ), 0, 1 );` in init.
```c
bool push_front( single_list_t *list, void *obj ) {
  single_node_t *tmp = malloc( sizeof( single_node_t ) );
  if ( tmp == NULL ) return false;
  tmp->element = obj;
  sem_wait( &( list->sem ) ); {
    tmp->next = list->head; list->head = tmp;
    if ( list->size == 0 ) list->tail = tmp;
    ++( list->size );
  } sem_post( &( list->sem ) );
  return true; }
```
- The braces around the critical section are optional, for clarity.
- Wrapping the whole function is suboptimal. **Including malloc is especially bad**: malloc can block on low memory while the semaphore is held, so nobody else can enter and the system may get stuck.

### L13 traps
- Know the six criteria and which attempt fails which.
- A semaphore has no peek and post has no waiter info.
- Mutex = ownership.
- Use initial value 1 for mutual exclusion, and pshared 0 for threads.
- Keep blocking calls out of the critical section.

---
## L14 — Synchronization Patterns

**Overview.** Semaphore patterns from the *Little Book of Semaphores*: signalling, rendezvous (2 and 3 threads), mutex, multiplex, barrier, turnstile and the reusable two-phase barrier, including the broken versions.

### Signalling (sem = 0)
```
A: 1. Statement A1  2. post( sem )
B: 1. wait( sem )   2. Statement B2
```
- If B waits first, it blocks. If A posts first, the value becomes 1 and B passes straight through. Either way **A1 runs before B2**.
- Here a thread posts a semaphore it never waited on, so a **mutex isn't always appropriate**.
- signalling.c: `sem_init(&sem,0,0)`. A sleeps 5 s, prints and posts. B sleeps 4 s, waits and prints. A's line always comes first.

### Rendezvous (aArrived = bArrived = 0)
The goal is A1 before B2 **and** B1 before A2.

| Version | Thread A | Thread B | Result |
|---|---|---|---|
| Wait first in both | A1; wait(bArrived); post(aArrived); A2 | B1; wait(aArrived); post(bArrived); B2 | **DEADLOCK** |
| Post first in both | A1; post(aArrived); wait(bArrived); A2 | B1; post(bArrived); wait(aArrived); B2 | **Best** |
| Mixed | A1; wait(bArrived); post(aArrived); A2 | B1; post(bArrived); wait(aArrived); B2 | Works, less efficient |

- **Wait first in both:** each thread waits for a post that never comes. **Deadlock** (informal): all threads are permanently stuck, and no external force such as a hardware interrupt can resolve it.
- **Post first in both:** the last thread to arrive posts and continues.
- **Mixed:** it doesn't deadlock, but it **may need an extra process switch**. Version 2 is **provably better**.
- **3 threads (slides and rendezvous.c):**
  - Posting once and waiting on both others **deadlocks**: one `post(aArrived)` wakes only one of the two waiters.
  - Analysis tool: **waits and posts must balance**.
  - Fix: each thread posts its own semaphore **twice**, then waits on the other two:
    `A1; post(aArrived); post(aArrived); wait(bArrived); wait(cArrived); A2` (B and C are symmetric).
  - This works but doesn't scale, since adding D changes A, B and C.

### Mutual exclusion (mutex = 1)
- `wait(mutex); critical section; post(mutex)`.
- **Initialising to 0 means nobody ever enters (deadlock).**
- **Symmetric** = all threads run the same code. It is predictable and scales to many threads. **Asymmetric** = threads run different code.

### Multiplex (initial value n)
- The same code as the mutex, but up to n threads may be inside at once.
- Examples: restaurant seats and fire occupancy limits; a database that handles 5 concurrent queries uses init 5.

### Barrier
Setup: `count` = 0, `mutex` = 1, `barrier` = 0.

| Version | Code | Result |
|---|---|---|
| 1 | `wait(mutex); count++; post(mutex); if count==n post(barrier); wait(barrier)` | Only one waiter is released; **the rest are stuck forever** |
| 2 | nth thread does `for i in 1..n post(barrier)` | Works, but the last thread is likely low priority, so worst case is **2n switches instead of n** |
| 3 (turnstile) | `wait(mutex); count++; post(mutex); if count==n post(barrier); wait(barrier); post(barrier)` | Good |
| 3A | `wait(mutex); count++; if count==n post(barrier); wait(barrier); post(barrier); post(mutex)` | **DEADLOCK** |

- A **turnstile** is a wait immediately followed by a post. It lets one thread through at a time and can be locked to bar everyone. It starts locked; the nth thread unlocks it, and each thread passing through unblocks the next.
- **Version 3 caveat:** `count` is read outside the mutex. That is dangerous, but the alternative (3A) is worse.
- **Version 3A:** the first thread blocks on `barrier` while holding `mutex`, so `count` sticks at 1. **"A common source of deadlock: blocking on a semaphore while inside a critical region."**

### Reusable barrier
The one-shot barrier never closes again, because `count` never decreases.

**Version 1:**
```
1 wait(mutex) 2 count++ 3 post(mutex) 4 if count==n 5 post(turnstile) 6 end
7 wait(turnstile) 8 post(turnstile) 9 [critical point]
10 wait(mutex) 11 count-- 12 post(mutex) 13 if count==0 14 wait(turnstile) 15 end
```
Threads n−1 and n can both see count==n and **both post**. The same problem at line 13 means **several threads can wait on the turnstile, giving deadlock**.

**Version 2** moves the checks inside the mutex:
```
1 wait(mutex) 2 count++ 3 if count==n 4 post(turnstile) 5 end 6 post(mutex)
7 wait(turnstile) 8 post(turnstile) 9 [critical point]
10 wait(mutex) 11 count-- 12 if count==0 13 wait(turnstile) 14 end 15 post(mutex)
```
A looping thread can get back through the first mutex and the still-open turnstile, **one "lap" ahead** of the others.

**Version 3 (two turnstiles, a two-phase barrier):**
```
 1. wait( mutex )
 2. count++
 3. if count == n
 4.     wait( turnstile2 )
 5.     post( turnstile1 )
 6. end if
 7. post( mutex )
 8. wait( turnstile1 )
 9. post( turnstile1 )
10. [critical point]
11. wait( mutex )
12. count--
13. if count == 0
14.     wait( turnstile1 )
15.     post( turnstile2 )
16. end if
17. post( mutex )
18. wait( turnstile2 )
19. post( turnstile2 )
```
- Initial values implied (not printed): mutex = 1, count = 0, **turnstile1 = 0 (locked), turnstile2 = 1 (open)**. The nth thread's wait(turnstile2) has to succeed.
- The seven-step diagram:
  1. Threads arrive.
  2. The nth thread arrives.
  3. It unlocks turnstile 1 and locks turnstile 2.
  4. Threads pass turnstile 1.
  5. The nth thread passes turnstile 1; it may not be the last to arrive there.
  6. The last thread to arrive locks turnstile 1 and unlocks turnstile 2.
  7. Threads leave.
- It is called a **two-phase barrier** because every thread waits twice.

### L14 traps
- Initial values: signalling 0, rendezvous 0/0, mutex 1, multiplex n, barrier 0 with mutex 1.
- Rendezvous order: wait-before-post in both threads deadlocks.
- Waits and posts must balance.
- Blocking while holding a mutex causes deadlock.
- Reusable barrier pitfalls: double post, double wait, and a thread lapping the others.

---
## L15 — The Producer-Consumer Problem

**Overview.** Classical problems (producer-consumer, readers-writers, dining philosophers) are used to test synchronization schemes. This lecture covers the bounded buffer: the busy-wait version, the counting-semaphore version, the multi-producer/consumer version with a mutex, the swapped-order deadlock, the C code, and the pthread mutex API.

### Problem
- Also called the **bounded-buffer** problem: a fixed-size shared buffer, with a producer adding and a consumer removing. It generalises to p producers and c consumers.
- The producer can't add to a **full** buffer (N of N items) and must wait. The consumer can't take from an **empty** buffer and must wait.
- The item `count` is shared, so it needs mutual exclusion. The maximum is BUFFER_SIZE.

### V1 — busy-waiting with one mutex
```
Producer: [produce]; added=false; while !added { wait(mutex); if count<BUFFER_SIZE { [add]; count++; added=true }; post(mutex) }
Consumer: removed=false; while !removed { wait(mutex); if count>0 { [remove]; count--; removed=true }; post(mutex) }; [consume]
```
It works but is inefficient.

### V2 — no busy-waiting, 1 producer and 1 consumer
- Two general semaphores: **items = 0** (full slots) and **spaces = BUFFER_SIZE** (empty slots).
```
Producer: 1.[produce item] 2.wait(spaces) 3.[add item to buffer] 4.post(items)
Consumer: 1.wait(items) 2.[remove item from buffer] 3.post(spaces) 4.[consume item]
```
- Assumptions: add and remove use the **"next" slot**, and there is **exactly one producer and one consumer**. Two producers could write the same slot.

### V3 — multiple producers and consumers (mutex = 1). CORRECT.
```
Producer                 Consumer
1. [produce item]        1. wait( items )
2. wait( spaces )        2. wait( mutex )
3. wait( mutex )         3. [remove item from buffer]
4. [add item to buffer]  4. post( mutex )
5. post( mutex )         5. post( spaces )
6. post( items )         6. [consume item]
```
- **A wait nested inside another wait is a warning sign.** It doesn't guarantee deadlock, but you must analyse it (e.g. by contradiction: try to build a deadlock; ideally have someone else check).
- V3 does not deadlock.

### V4 — swapped order. DEADLOCK.
```
Producer: [produce]; wait(mutex); wait(spaces); [add]; post(items); post(mutex)
Consumer: wait(mutex); wait(items); [remove]; post(spaces); post(mutex); [consume]
```
- With an empty buffer and the consumer running first: the consumer holds mutex and blocks on items, and the producer blocks on mutex. **Deadlock.**
- The slides add that **the producer can do the same when the buffer is full**.
- It probably works most of the time, but **one deadlock scenario is enough to reject a solution**.

### C, 1 producer and 1 consumer (BUFFER_SIZE 20, 10000 items)
```c
void* producer( void* arg ) { int pindex = 0;
  while( counter < 10000 ) { int v = produce();
    sem_wait( &spaces ); buffer[pindex] = v; pindex = (pindex + 1) % BUFFER_SIZE; sem_post( &items ); }
  pthread_exit( NULL ); }
void* consumer( void* arg ) { int cindex = 0; int ctotal = 0;
  while( ctotal < 10000 ) { sem_wait( &items ); int temp = buffer[cindex]; buffer[cindex] = -1;
    cindex = (cindex + 1) % BUFFER_SIZE; sem_post( &spaces ); consume( temp ); ++ctotal; }
  pthread_exit( NULL ); }
/* main: buffer = malloc(BUFFER_SIZE*sizeof(int)), fill with -1; sem_init(&spaces,0,BUFFER_SIZE); sem_init(&items,0,0);
   create prod & con; join both; free(buffer); sem_destroy both; pthread_exit(0); */
```
The buffer is circular (`%`), and consumption happens outside the synchronised region.

### pthread mutex
```c
pthread_mutex_init( pthread_mutex_t *mutex, pthread_mutexattr_t *attributes )
pthread_mutex_lock( pthread_mutex_t *mutex )
pthread_mutex_trylock( pthread_mutex_t *mutex ) /* Returns 0 on success */
pthread_mutex_unlock( pthread_mutex_t *mutex )
pthread_mutex_destroy( pthread_mutex_t *mutex )
pthread_mutex_t mymutex = PTHREAD_MUTEX_INITIALIZER;
```
- init returns an int. The attributes (mostly priorities) may be NULL. **A new mutex is unlocked.**
- **lock blocks**; **trylock doesn't block** (covered properly later).
- **Errors:** unlocking a mutex that isn't locked, or **unlocking a mutex owned by another thread**.
- Attributes created with mutexattr_init must be destroyed with mutexattr_destroy.
- **Destroying a locked mutex is undefined behaviour**: it may work sometimes or on some systems and then break. Reading an uninitialised variable is another UB example.

### pc.c — 10 producers and 10 consumers, BUFFER_SIZE 100
- The producer's loop: `sem_wait(&spaces); pthread_mutex_lock(&mutex); buffer[pindex]=num; pindex=(pindex+1)%BUFFER_SIZE; pthread_mutex_unlock(&mutex); sem_post(&items);`
- The consumer mirrors it with items/spaces, sets `buffer[cindex] = -1`, and calls consume after unlocking.
- `pindex`/`cindex` are **global**, so they are protected by the mutex.
- Each thread gets its **own malloc'd int id**, which the thread frees.
- main: `sem_init(&spaces,0,BUFFER_SIZE); sem_init(&items,0,0); pthread_mutex_init(&mutex,NULL);` then join all 20 and destroy everything.
- **datarace.c:** the worker locks around `global++`, but main prints `global` 10000 times **without the lock**. That read is still a data race.

### L15 traps
- Initial values: items = 0, spaces = N, mutex = 1.
- Wait on the counting semaphore **before** the mutex; swapping them deadlocks on an empty or full buffer.
- Know why the mutex is needed with multiple producers or consumers.
- The mutex errors, and UB when destroying a locked mutex.

---
## L16 — The Readers-Writers Problem

**Overview.** Any number of readers may be in the critical section, but a writer needs exclusive access. Covers the lightswitch solution (starves writers), the turnstile fix, writer priority, pthread_rwlock, and search-insert-delete.

### Rules
- Any number of readers may be inside together. Only one writer may be inside, and then no readers.
- It is like a file system.
- It differs from producer-consumer because readers don't modify the data.
- General mutual exclusion would work but costs a lot of performance.

### S1 — lightswitch (readers = 0, mutex = 1, roomEmpty = 1)
```
Writer: 1.wait(roomEmpty) 2.[write data] 3.post(roomEmpty)
Reader: 1.wait(mutex) 2.readers++ 3.if readers==1 4.  wait(roomEmpty) 5.end if 6.post(mutex)
        7.[read data] 8.wait(mutex) 9.readers-- 10.if readers==0 11.  post(roomEmpty) 12.end if 13.post(mutex)
```
- The first reader in locks the room and the last one out unlocks it: the **light switch** (first in turns the lights on, last out turns them off).
- The reader's wait on roomEmpty happens while holding mutex. This is **not a deadlock**: it only blocks while a writer is inside, and the write takes finite time.
- **Flaw: writer starvation.** New readers keep arriving, so the room is never empty and the writer waits forever.
  - It isn't deadlock, because readers make progress. It is **starvation**: a thread never gets a chance to run.
  - It violates criterion 3, and it disqualifies the solution as surely as deadlock, even if it is unlikely.

### S2 — no starvation (add turnstile = 1)
```
Writer: 1.wait(turnstile) 2.wait(roomEmpty) 3.[write data] 4.post(turnstile) 5.post(roomEmpty)
Reader: 1.wait(turnstile) 2.post(turnstile) 3.wait(mutex) 4.readers++ 5.if readers==1 6.  wait(roomEmpty) 7.end if
        8.post(mutex) 9.[read data] 10.wait(mutex) 11.readers-- 12.if readers==0 13.  post(roomEmpty) 14.end if 15.post(mutex)
```
- A writer locks the turnstile, so no new readers start (other writers queue there too). The current readers finish in finite time, then the writer writes.
- **No deadlock:** a writer blocked on roomEmpty is waiting for readers that will leave.
- **Neither readers nor writers starve.**
- **No writer priority:** a writer's post(turnstile) may release a reader, and many readers may get in before the next writer.

### S3 — writer priority (readers may starve; acceptable here)
- roomEmpty is split into **noReaders** and **noWriters**. A reader inside holds noWriters; a writer holds both.
- Initial values implied: all semaphores 1, counts 0.
```
Writer                          Reader
 1. wait( writeMutex )           1. wait( noReaders )
 2. writers++                    2. wait( readMutex )
 3. if writers == 1              3. readers++
 4.     wait( noReaders )        4. if readers == 1
 5. end if                       5.    wait( noWriters )
 6. post( writeMutex )           6. end if
 7. wait( noWriters )            7. post( readMutex )
 8. [write data]                 8. post( noReaders )
 9. post( noWriters )            9. [read data]
10. wait( writeMutex )          10. wait( readMutex )
11. writers--                   11. readers--
12. if writers == 0             12. if readers == 0
13.    post( noReaders )        13.     post( noWriters )
14. end if                      14. end if
15. post( writeMutex )          15. post( readMutex )
```
The writer's complexity goes up a lot; it is roughly the mirror image of the reader.

### rwlock
```c
pthread_rwlock_init( pthread_rwlock_t * rwlock, pthread_rwlockattr_t * attr )
pthread_rwlock_rdlock / pthread_rwlock_tryrdlock / pthread_rwlock_wrlock / pthread_rwlock_trywrlock ( pthread_rwlock_t * rwlock )
pthread_rwlock_unlock( pthread_rwlock_t * rwlock )
pthread_rwlock_destroy( pthread_rwlock_t * rwlock )
```
- Read-locking **n times needs n unlocks**.
- There is a **single unlock** that releases whatever the caller holds (like close()).
- Priority is **implementation defined**. If possible, a writer takes precedence among threads of equal priority.
- **Old way:**
  - Globals: `int readers; pthread_mutex_t mutex; sem_t roomEmpty`, with init `readers=0; pthread_mutex_init(&mutex,NULL); sem_init(&roomEmpty,0,1)`.
  - Writer: sem_wait(roomEmpty), write, sem_post.
  - Reader: the lightswitch, using pthread_mutex_lock/unlock around readers++/-- and sem_wait/sem_post on roomEmpty.
  - roomEmpty must be a **semaphore, not a mutex**, because a different reader may post it.
- **With rwlock:** writer = `wrlock; write_data; unlock`, reader = `rdlock; read_data; unlock`, plus init and destroy.

### Search-Insert-Delete
| Thread type | Functions | Rules | Resembles |
|---|---|---|---|
| Searchers | `void search(void* target)` | concurrent with each other | readers |
| Inserters | `node* find_insert_location()` then `void insert(void* to_insert, node* after)` | add to the end; one insert at a time, but parallel with any number of searches | readers with an extra rule |
| Deleters | `void delete(void* to_delete)` | remove from anywhere; one at a time, with no inserters and no searchers | writers |

```c
pthread_mutex_t searcher_mutex, inserter_mutex, perform_insert; sem_t no_searchers, no_inserters; int searchers, inserters;
void init( ) { pthread_mutex_init(&searcher_mutex,NULL); pthread_mutex_init(&inserter_mutex,NULL); pthread_mutex_init(&perform_insert,NULL);
  sem_init( &no_inserters, 0, 1 ); sem_init( &no_searchers, 0, 1 ); searchers = 0; inserters = 0; }
void* searcher_thread( void *target ) {
  pthread_mutex_lock( &searcher_mutex ); searchers++; if ( searchers == 1 ) sem_wait( &no_searchers ); pthread_mutex_unlock( &searcher_mutex );
  search( target );
  pthread_mutex_lock( &searcher_mutex ); searchers--; if ( searchers == 0 ) sem_post( &no_searchers ); pthread_mutex_unlock( &searcher_mutex ); }
void* deleter_thread( void* to_delete ) {
  sem_wait( &no_searchers ); sem_wait( &no_inserters ); delete( to_delete ); sem_post( &no_inserters ); sem_post( &no_searchers ); }
void* inserter_thread( void *to_insert ) {
  pthread_mutex_lock( &inserter_mutex ); inserters++; if ( inserters == 1 ) sem_wait( &no_inserters ); pthread_mutex_unlock( &inserter_mutex );
  node * insert_after = find_insert_location( );
  pthread_mutex_lock( &perform_insert ); insert( to_insert, insert_after ); pthread_mutex_unlock( &perform_insert );
  pthread_mutex_lock( &inserter_mutex ); inserters--; if ( inserters == 0 ) sem_post( &no_inserters ); pthread_mutex_unlock( &inserter_mutex ); }
```
- There are **two lightswitches**. The deleter acquires **both** semaphores, and the `perform_insert` mutex serialises the actual inserts.
- Open question from the notes: could this be done with a pthread_rwlock_t?

### L16 traps
- Starvation vs deadlock.
- In the lightswitch, the first in waits and the last out posts, and it needs a semaphore.
- The turnstile prevents starvation but gives no writer priority.
- Writer priority can starve readers.
- rwlock has a single unlock, needs n unlocks for n read-locks, and its priority is implementation-defined.
- The deleter takes both semaphores.

---
## Quick reference: initial values
| Pattern | Initial values |
|---|---|
| Signalling | sem 0 |
| Rendezvous | aArrived 0, bArrived 0 (cArrived 0) |
| Mutex | 1 |
| Multiplex | n |
| Barrier | mutex 1, barrier 0, count 0 |
| Two-phase barrier | mutex 1, turnstile1 0, turnstile2 1 (implied) |
| Producer-consumer | items 0, spaces BUFFER_SIZE, mutex 1 |
| Readers-writers | mutex 1, roomEmpty 1, turnstile 1 |
| Writer priority | all 1 (implied) |
| Search-insert-delete | no_searchers 1, no_inserters 1 |

**Deadlock heuristics from the notes:**
- A nested wait while holding a mutex is a red flag that needs analysis.
- Blocking on a semaphore inside a critical region is a common source of deadlock.
- Waits and posts must balance.
- One counter-example scenario is enough to reject a solution.

---

## Coverage gaps (read first)

- **"Process initiation denial"** is not in L18 or its slides. L18 covers deadlock avoidance as: limiting concurrent philosophers, ordering of resources, safe/unsafe states and safe sequences, the resource-allocation-graph algorithm (claim edges), and the Banker's algorithm (which is resource allocation denial in practice, though the notes never use that name).
- **C11 `<stdatomic.h>` API** (`atomic_int`, `atomic_fetch_add`, `memory_order` and so on) is not covered. L21 says only that "in the C11 (2011) standard, atomic types were finally introduced as part of the language specification". The API it actually teaches is the GCC `__sync_*` builtins.
- **"Spurious wakeup"** never appears in L21. The `while` loop around `pthread_cond_wait` shows up in the code (`watch_count`), but the notes never explain why a loop is used. The notes do cover the **lost wakeup problem**.
- **Wait-for graph cycle detection** is described only informally, not as a formal algorithm.

---

## L17 — Deadlock

**Overview.** Starts with the Dining Philosophers to motivate deadlock and starvation. Then gives the formal definition of deadlock, reusable vs consumable resources, the four conditions for deadlock, and resource allocation graphs (RAGs). Lists the four approaches to dealing with deadlock and covers Option 1 (ignore it) and Option 2 (prevention: knocking down the mutual exclusion, hold-and-wait and no-preemption "pillars", including two-phase locking with trylock).

### Dining Philosophers (Dijkstra, 1965)
- n philosophers, usually 5. There are 5 single chopsticks and a bowl of rice. A philosopher needs **both** the left and right chopstick to eat. Philosophers are polite: they never grab a chopstick out of a colleague's hands. After eating, a philosopher puts both chopsticks down and goes back to thinking.
- It is a "convenient and memorable example of a whole class of problems", not a realistic model.

**Solutions presented and their flaws:**
1. **Naive: one binary semaphore per chopstick; take left, then right.** Flaw: if everyone sits down at once, everyone grabs their left chopstick and nobody can get their right one. That is **deadlock**. A philosopher who can never get both chopsticks **starves** (this is where the term "starvation" comes from).
2. **Protect the whole table with one binary semaphore.** No deadlock and no starvation. Flaw: **suboptimal**, because only one philosopher eats at a time even though there are 5 seats and 5 chopsticks. Poor concurrency and poor resource use.
3. **Limit the table to 4 philosophers at once** (a general semaphore with maximum and initial value 4). By the **pigeonhole principle** (k pigeonholes and more than k pigeons means some hole holds at least two), at least one of the four can get two chopsticks. L18 reframes this as avoidance: with 4 philosophers and 5 chopsticks there are not enough requests to complete a cycle. Flaw (L18): "suitable, but not necessarily generalizable to all deadlock situations."
4. **Asymmetry: some philosophers pick up left first, others right first.** No deadlock. L18 generalizes this to resource ordering (chopsticks numbered 0–4, requested in ascending order).
5. **Two-phase locking with `pthread_mutex_trylock`** (see below). Prevents deadlock by breaking hold-and-wait. Flaw (L19): it can cause **livelock** if all philosophers move in perfect lock-step (pick up, fail, put down, repeat).

### Deadlock: definition
- Informally: all processes are "stuck".
- **Formal definition (from [osi]):** "the **permanent** blocking of a set of processes that either compete for system resources or communicate with each other." The emphasis is on *permanent*. Being stuck temporarily, for example while waiting for a disk read, is not deadlock.
- A set of processes is truly deadlocked when **each process in the set is blocked on some event that can only be triggered by another blocked process in the set**.
- **Traffic example:** a four-way stop with quadrants a, b, c, d. Each car needs two quadrants. The Highway Traffic Act rule (yield to the vehicle on your right) works for 3 or fewer cars. With 4 cars there is the potential for deadlock, and it becomes actual deadlock if every driver goes.
- **Classic P/Q example (reusable resources):**
  ```
  Thread P            Thread Q
  1. wait( a )        1. wait( b )
  2. wait( b )        2. wait( a )
  3. [critical sec]   3. [critical sec]
  4. post( a )        4. post( b )
  5. post( b )        5. post( a )
  ```
  This deadlocks only sometimes. It happens if P locks `a`, a switch occurs, and Q locks `b`.

### Reusable vs Consumable resources
- **Reusable:** "can be used by one process at a time, and is not depleted by that use." A process locks it, uses it, and releases it. Examples: **processors, memory, files, semaphores.** The P/Q deadlock involves reusable resources.
- **Consumable:** "created and destroyed upon consumption." Example: pressing "Z" generates an interrupt and a character in a buffer, and the process that consumes it removes it. Others: **interrupts, posts, messages**. Deadlock is less likely, but still possible. Example: every process does a blocking receive and none sends first.

### Four conditions for deadlock (exact names)
1. **Mutual Exclusion**: A resource belongs to, at most, one process at a time.
2. **Hold-and-Wait**: A process that is currently holding some resources may request additional resources and may be forced to wait for them.
3. **No Preemption**: A resource cannot be "taken" from the process that holds it; only the process currently holding that resource may release it.
4. **Circular-Wait**: A cycle in the resource allocation graph.

**Key nuance (exam trap):** if conditions 1–3 hold, deadlock is *possible*. It only *happens* if condition 4 is also fulfilled. Conditions 1–3 are called the "three pillars" (necessary conditions).

### Resource Allocation Graph (RAG) notation
- A directed graph of processes, resources, and which resources are held by which processes.
- **Process** = circle labelled P_n. **Resource** = box labelled R_n, containing one or more **black dots**, one per instance. A binary semaphore has 1 dot; a general semaphore has 1 or more.
- **Request edge:** P_i → R_j (the process requests the resource).
- **Assignment edge:** R_j → P_i (the process holds the resource).
- When a request is made, a request edge is inserted. If the request is fulfilled, it is *instantly* turned into an assignment edge. When the resource is released, the assignment edge is deleted.
- **No cycle means no process is deadlocked (certain).** **A cycle means some process *may* be deadlocked.** A cycle is **not sufficient** when resources have multiple instances.
- Cycle-but-no-deadlock example (rag3): R1 and R2 each have 2 instances. P1 → R1 → P3 → R2 → P1 forms a cycle, but R1 is also assigned to P2 and R2 to P4. P2 and P4 are not in the cycle, so when they release their resources, P1 and P3 can proceed.
- Deadlock example (rag2): R1 (1 instance) → P2. P2 requests R3. R3 (1 instance) → P3. P3 requests R2. R2 (2 instances) → P1 and P2. P1 requests R1. There are cycles P1→R1→P2→R3→P3→R2→P1 and P2→R3→P3→R2→P2, and the system is deadlocked.

### Four approaches to dealing with deadlock
1. Ignore it. 2. Deadlock prevention. 3. Deadlock avoidance. 4. Deadlock detection (followed by recovery).

**Option 1: Ignore it** (the slides call it the "Ostrich Algorithm"). Microsoft Windows takes this approach: the user sees "not responding" and kills processes in Task Manager. OS designers can blame application authors, but as program authors we cannot pass the buck.

### Option 2: Deadlock Prevention — knock down one of the three pillars (conditions 1–3)
| Pillar attacked | Strategy | Verdict in notes |
|---|---|---|
| **Mutual Exclusion** | Disallow mutual exclusion | Not generally acceptable: "a cure that is worse than the disease", because it causes inconsistent state or crashes. *But* in your own program, if you can give each thread its own copy of the data, or find an algorithm that needs no lock, do so. "Locking ... [is something] we use because we must, not because we like to." |
| **Hold-and-Wait** | Guarantee that a process holds no other resource when it requests one: request everything up front, or release everything before asking for more | Commercial OSes don't do this. Requesting everything up front is impossible: you aren't asked when opening a document whether you'll print later. Releasing everything is also impossible, because memory can't be easily released (the OS may collect and reassign it). Releasing only *some* resources makes deadlock **less likely, not impossible** [mte241]. |
| **Hold-and-Wait** | **Two-phase locking**: try to lock a group of resources at once. If you don't get everything, release what you got and try again, so a process never waits while holding resources | Doesn't work with plain semaphore `wait`, because a blocked process never gets the chance to release what it holds. Needs non-blocking "try" functions that return success or failure. |
| **No Preemption** | Allow preemption: the OS forcibly removes resources. Example: P1 holds R1 and R2 and wants R3, which is unavailable, so P1 blocks. P2 requests R1 and R2, so they are taken from P1 and added to P1's wait list (P1 now waits for all three). P1 is unblocked when all three are available. | Only the OS can do this; program designers can't. The resource's state must be saveable and restorable (for example, a CPU and its registers). A printer can't be preempted, or the printout becomes a jumble. "Preemption is also not sufficient to prevent deadlock from ever transpiring, it once again only makes it less likely." |
| (Circular wait) | Resource ordering. Covered in **L18** as an *avoidance* technique ("do not allow a cycle in the RAG"). | See L18. |

**Trylock functions** (non-blocking):
```c
int pthread_mutex_trylock( pthread_mutex_t * mutex )
int pthread_rwlock_tryrdlock( pthread_rwlock_t * rwlock )
int pthread_rwlock_trywrlock( pthread_rwlock_t  * rwlock )
int sem_trywait( sem_t * sem );
```
- **Return 0 means the lock was acquired.** "It's extremely important to check and see if the return code is 0, because that is the only way to know if the lock was acquired. The call is non-blocking so the code will carry on regardless."
- `sem_trywait`: if the call would have blocked, it **returns -1 and `errno` is set to `EAGAIN`**.

**Two-phase locking for the dining philosophers (verbatim):**
```c
int locked_both = 0;
while( locked_both == 0 ) {
  int locked1 = pthread_mutex_trylock( chopstick1 );
  int locked2 = pthread_mutex_trylock( chopstick2 );
  if (locked1 != 0 && locked2 == 0) {
    pthread_mutex_unlock( chopstick2 );
  } else if (locked1 == 0 && locked2 != 0 ) {
    pthread_mutex_unlock( chopstick1 );
  } else if (locked1 != 0 && locked2 != 0 ) {
    /* Do nothing */
  } else {
    locked_both = 1;
  }
}
eat( );
pthread_mutex_unlock( chopstick1 );
pthread_mutex_unlock( chopstick2 );
```
You should be able to argue that (1) a philosopher eats only with both chopsticks, and (2) deadlock does not occur. Note that `!= 0` means "not acquired".

---

## L18 — Deadlock Avoidance

**Overview.** Prevention only made deadlock *less likely*, so we have to live with a system where deadlock is possible. "Possible is not inevitable": avoid it when there is danger. **The basic strategy: do not allow a cycle in the resource allocation graph.** Covers resource ordering (with proof), safe/unsafe states and safe sequences, the resource-allocation-graph algorithm with claim edges, and the Banker's algorithm.

### Limiting philosophers to 4
With 4 philosophers and 5 chopsticks there are insufficient requests to complete a cycle. Suitable, but not generalizable.

### Ordering of resources (attacks Circular-Wait)
- In the P/Q example, there is no deadlock if both request `a` and `b` in the same order (either order works).
- **Formal rule:** resources R = {R_0, ..., R_m}, and each R_k gets a unique integer f(R_k).
  - A process holding R_i may request R_j **only if f(R_j) > f(R_i)** (strictly greater). If a process needs more than one of R_i, it must request all of them **at once, in a single request**.
  - To get R_i while holding R_j where f(R_j) > f(R_i), the process **must release every R_k with f(R_k) ≥ f(R_i)**.
  - If both protocols are followed, circular wait cannot hold [osc].
- **Philosophers:** chopsticks are numbered 0–4 and requested in ascending order. Philosopher 1 takes 0 then 1, philosopher 2 takes 1 then 2, and so on. The last philosopher would have taken 4 then 0, which is now forbidden, so they take **0 (on the right) then 4 (on the left)**. That philosopher blocks on 0, so chopstick 4 is free for the second-to-last philosopher, and deadlock is avoided.
- **Proof by contradiction:** assume a circular wait among {P_0..P_n} over {R_0..R_n}, where P_i waits for R_i, which is held by P_{i+1}, and P_n waits for R_n, held by P_0. Since P_{i+1} holds R_i while requesting R_{i+1}, f(R_i) < f(R_{i+1}) for all i. That gives f(R_0) < f(R_1) < ... < f(R_n) < f(R_0), which is impossible.
- **In practice** the order is enforced by coding convention and code review (for example, alphabetical order or order in a file). Pitfall: one mutex can be pointed to by two pointers, so which name is "correct"?

### Safe and unsafe states ("Stay Alert, Stay Safe")
- Processes must declare **in advance the maximum number of resources of each type they might need**.
- **Safe state:** "there is some scheduling order in which every process can run to completion even if all of them suddenly request their maximum resources immediately" [mos].
- **Safe sequence:** <P_1, ..., P_n> is safe if, for each P_i, the requests P_i can still make can be satisfied by **currently available resources plus resources held by all P_j with j < i**. If P_i's needs aren't available, it waits for all P_j to finish and release.
- **Unsafe** = any state that is not safe. **Safe means no deadlock. Unsafe does NOT mean deadlock**; it means deadlock is *possible*. The analysis is worst-case (everyone immediately requests their maximum), and real processes may never do so.

**Worked example (single resource type, 10 instances total) [mos]:**

Initial state (a): A has 3 (max 9), B has 2 (max 4), C has 2 (max 7). Free: 3. **Safe:**
| Step | A Has/Max | B Has/Max | C Has/Max | Free |
|---|---|---|---|---|
| (a) initial | 3/9 | 2/4 | 2/7 | 3 |
| (b) B runs and gets 2 more | 3/9 | 4/4 | 2/7 | 1 |
| (c) B finishes and releases | 3/9 | 0/– | 2/7 | 5 |
| (d) C gets 5 more | 3/9 | 0/– | 7/7 | 0 |
| (e) C finishes | 3/9 | 0/– | 0/– | 7 |
Then A needs 6 more, 7 are free, so A completes. The safe sequence is **B, C, A**. Only *one* path to completion is needed.

Now suppose **A requests and is granted 1 more**. State (b): A has 4 (max 9), B has 2 (max 4), C has 2 (max 7). Free: 2. **Unsafe:**
- A needs 5 and C needs 5, but only 2 are free. B needs 2 and 2 are free, so B runs: (c) B 4/4, free 0. B finishes: (d) free 4.
- Now A needs 5 and C needs 5, with only 4 free. No path remains, so the state is **unsafe**.
- This is still not necessarily deadlock: C might never need all 7.
- Granting A's request moved the system from safe to unsafe. **That is exactly the kind of request the Banker's algorithm denies or defers.**

### Resource-Allocation-Graph Algorithm (avoidance)
- **Only applicable when each resource has a single instance**, and all resources a process will need must be **declared in advance**. This is relaxed slightly if additional claims are allowed only when none of the process's requests have yet been made.
- New edge type: the **claim edge**, drawn with a **dashed line**. It means the process *may* request the resource in the future.
  - Claim → request edge when the process actually requests the resource.
  - Request → assignment edge when the request is granted.
  - **On release, the assignment edge reverts to a claim edge.**
- **A request is granted only if converting the request edge to an assignment edge does not create a cycle** (use a cycle-detection graph algorithm). No cycle means the system won't enter an unsafe state. A cycle means the request is not granted.
- Figure: R1 is assigned to P1. P2 requests R1. P1 and P2 both have dashed claim edges to R2. Granting R2 to P2 would make a cycle, so it must not be granted.

### The Banker's Algorithm (multiple instances)
- Named for a small-town banker who doesn't want to allocate cash so that customers can no longer be satisfied. Banks lend more than they hold, betting that not everyone withdraws at once (a "run" on the bank).
- **The safe/unsafe analysis above is the foundation of the Banker's algorithm.** When the OS receives a request, it evaluates whether granting it would move the system to an unsafe state. If so, **the request is denied, or the requester is blocked until it can be granted without making the state unsafe.** This is how deadlock is avoided.
- **Data structures (multi-resource, from the [mos] figure):**
  - Left matrix: **resources currently assigned** (rows are processes, columns are resource types).
  - Right matrix: the text says "the **maximum** number of resources that a process might need to complete execution", but the figure labels it "**Resources still needed**" (the unmet need). The safety check uses the *unmet* needs.
  - Vectors: **E** = existing resources, **P** = resources possessed (currently allocated in total), **A** = available instances. (A = E − P.)
- **Safety check (exact steps from the notes):**
  1. Look for a row r in the matrix whose **unmet resource needs are ≤ the available resources in A**. **If no such row exists, the system state is unsafe.**
  2. Assume the process from r gets all the resources it needs. **Mark that process as terminated and put all its resources into A**, the available pool.
  3. Repeat steps 1 and 2 until either (i) **all processes are marked terminated, so the initial state was safe**; or (ii) **no process remains whose needs can be met, so the initial state is unsafe**.
  - If more than one process qualifies in step 1, **it doesn't matter which you choose**: A can only stay the same or grow, never shrink.
- **Deciding a request:** do a **"what-if" calculation**. Assume the request is granted, then run the safety check on the new state. If it is unsafe, **defer or deny** the request.
- A formal mathematical description is in [osc] but is not reproduced in the notes.

**Figure data (bankers-multiple.png, [mos]).** Columns are Tape drives, Plotters, Printers, CD ROMs.
| Process | Assigned | Still needed |
|---|---|---|
| A | 3 0 1 1 | 1 1 0 0 |
| B | 0 1 0 0 | 0 1 1 2 |
| C | 1 1 1 0 | 3 1 0 0 |
| D | 1 1 0 1 | 0 0 1 0 |
| E | 0 0 0 0 | 2 1 1 0 |

E = (6 3 4 2), P = (5 3 2 2), A = (1 0 2 0).

**[DERIVED]** walkthrough of the safety check:
- With A=(1020) only D can run (needs 0010). A becomes 1020+1101 = **2121**.
- Then A can run (1100 ≤ 2121). A becomes 2121+3011 = **5132**.
- Then B (0112 ≤ 5132). A becomes **5232**.
- Then C (3100). A becomes **6342**.
- Then E (2110). A stays **6342** = E.
- The state is **safe**, with sequence D, A, B, C, E. (Initially A, B and C cannot go: A needs a plotter, B needs 2 CD ROMs, C needs 3 tapes.)

**Why the Banker's algorithm is "utterly useless" in practice** [mos]:
1. Processes rarely know their maximum resource needs in advance.
2. The number of processes is not fixed (users log in and out, and launch and close programs).
3. Resources thought to be available can suddenly vanish (a device unplugged, the network down, a broken printer).

**Summary of avoidance (slides):** avoidance can prevent deadlock without preempting resources or forbidding hold-and-wait. But it **requires a fixed number of known resources**, **requires foreknowledge** of each process's needs, and, **because it deals with the worst case, it reduces system performance in the name of safety** (it is conservative).

---

## L19 — Deadlock Detection & Recovery (and Livelock)

**Overview.** Prevention and avoidance have significant drawbacks; avoidance is conservative and blocks requests if there is even a small chance of deadlock. The alternative is to let all requests proceed, **detect** deadlock later, and **recover**. Covers wait-for graphs, the general detection algorithm (with a worked example), the "assumption" algorithm (watchdog timer), when to run detection, recovery strategies (Robbery, Mass Murder, Murder, Time Travel, Armageddon), victim selection, "miscarriages of justice", and livelock.

- The OS is best positioned to detect deadlock, but **commercial OSes don't**. A program can try, but it won't have the full picture: it can't see inside other processes or the kernel. **Database servers** are a real example of programs that detect and resolve deadlock.

### Wait-for graph (single-instance resources)
- Remove the resource boxes from the RAG. The edge **P_i → P_j exists iff the RAG has a request edge P_i → R_k and an assignment edge R_k → P_j**.
- **A cycle in the wait-for graph exists if and only if a deadlock exists** (for single-instance resources).
- Cycle detection is **Θ(n²)**, where n is the number of nodes. Informal premise: for each node n, examine each path from it. On a dead end, try the next path. If n is reached again on the current path, a cycle is detected and the algorithm stops.

### General Deadlock Detection Algorithm (multiple instances) [mos]
- n processes P_1..P_n and m resource types.
- **E** = existing resource vector [E_1..E_m] (total instances). **A** = available resource vector [A_1..A_m].
- **C** = current allocation matrix (n×m). Row i is what P_i holds; C_ij is the number of instances of resource j that P_i holds.
- **R** = request matrix (n×m). R_ij is the number of instances of resource j that P_i wants.
- Invariant: **Σ_{i=1..n} C_ij + A_j = E_j** (every resource is either allocated or available).
- Vector comparison: **A ≤ B means A_i ≤ B_i for all i**.
- Start: all processes unmarked. The algorithm assumes the worst case (processes keep everything until they terminate).
  1. **Search for an unmarked process whose requests can all be satisfied with the available resources in A: find P_i such that row R_i ≤ A.**
  2. **If one is found, add its allocated resources to the available vector and mark it: A = A + C_i. Go back to step 1.**
  3. **If no process was found in step 1, the algorithm terminates.**
- **Any processes still unmarked at the end are deadlocked** (there are at least two).
- Runtime: **Θ(m × n²)**. It is similar to the Banker's algorithm.

**Worked example (verbatim numbers):** 4 resource types, 3 processes.
```
E = [4, 2, 3, 1]          A = [2, 1, 0, 0]
C = | 0 0 1 0 |           R = | 2 0 0 1 |
    | 2 0 0 1 |               | 1 0 1 0 |
    | 0 1 2 0 |               | 2 1 0 0 |
```
- P1 can't run: it needs R_14 = 1 and there is no resource 4. P2 can't run: it needs resource 3 and none is available. **P3 can run.** A = [2,1,0,0] + [0,1,2,0] = **[2, 2, 2, 0]**. Mark P3.
- P1 still can't run (no resource 4). **P2 can.** A = [2,2,2,0] + [2,0,0,1] = **[4, 2, 2, 1]**. Mark P2.
- **P1 can now run.** A = **[4, 2, 3, 1]**. Mark P1.
- All processes are marked, so there is **no deadlock**. Sanity check: **the final A equals E** when there is no deadlock.

### The Assumption Algorithm
- If an operation is taking too long, **assume deadlock** and act. It might declare deadlock when there is none, a tradeoff that comes from incomplete information.
- Implementation: a **watchdog timer**. Start a timer with the task. If the task finishes first, cancel the timer. If the timer fires, assume deadlock and resolve it.

### When to detect
- The algorithms are expensive: simple Θ(n²), general Θ(m×n²).
- Options: on every resource request (expensive); **only when a request can't be granted**, meaning a process blocks (the obvious optimization); or **periodically**.
- The choice depends on **how often deadlock is expected** and **how severe** it is. Frequent or severe deadlock means check often.
- **Run it when CPU utilization is low**: it avoids running an expensive algorithm while the system is busy, and **a drop in CPU usage may itself indicate that many processes are deadlocked**.

### Recovery strategies (manual operator recovery is also possible but not discussed). They are not mutually exclusive.
1. **Robbery = preemption.** This is the same as knocking down the no-preemption pillar, but done only after deadlock is detected. Example: P1 holds R1 and needs R2, P2 holds R2 and needs R1. Block P2, take R2, give it to P1, and return it to P2 later. **A victim must be chosen.** The resource must have saveable and restorable state: a printer or memory is not realistic; a processor or network access might be.
2. **Mass Murder.** Kill **all** deadlocked processes. Surprisingly common, certain to break the cycle, and needs no victim selection ("kill 'em all and let root sort them out"). Flaw: on restart the same circumstances may recur, unless the deadlock was caused by unlucky timing. It may also be unnecessary, since killing just one might suffice.
3. **Murder.** Kill processes **selectively** (victim selection matters). After each kill, **rerun detection**. If deadlock persists, repeat (select a victim, kill it, free its resources, re-check) until the logjam breaks.
4. **Time Travel = rollback** to a saved state, called a **checkpoint** (creating one is **checkpointing**). Checkpoints are taken periodically or before a resource-heavy operation. A checkpoint contains the **memory image, including the call stack, and the resource state**; it is written to disk and persists while the process runs. This is analogous to svn or git reverts and database rollbacks. Flaw: rollback may just move the process back along the same road to deadlock, or a different ordering may avoid it. Try a few times, then switch strategy.
5. **Armageddon = reboot the system.** It kills everything, stuck or not, but guarantees a valid state. **NASA's Spirit rover** uses this on detecting deadlock. Easy to implement but **most disruptive**.

### Victim selection
- Random selection sometimes works, but an informed choice is better.
- **The victim need not be in the deadlock**: if P1 and P2 are deadlocked and P3 holds an instance P1 needs, killing P3 frees both.
- Treat it as an optimization problem: define a **cost function**, evaluate it, and choose the lowest cost. **Factors [osc]:**
  1. Priority of the process.
  2. How long the process has been executing.
  3. How long it has remaining, if known.
  4. What resources it has (number and type).
  5. Future resource requests, if known.
  6. Whether it is user-interactive or background.
  7. How many times, if any, it has already been selected as a victim.
- **Favour older processes, so young processes tend to be chosen**, because:
  (1) restarting an old process is more expensive (more work lost);
  (2) if the oldest were always chosen, it might never finish (**starvation**);
  (3) with aggressive killing, nothing might ever complete, because each process gets killed shortly after becoming the oldest.
- Factor 7 (victim count) exists **to prevent starvation**: selection tends to produce the same result each time.

### Miscarriages of justice
- The detection algorithm is **conservative**: it assumes processes hold everything until termination, so it may **report deadlock when there is none** and kill an innocent process.
- This is acceptable **if the recovery strategy has no unexpected side effects** (such as asking the user the same question twice). Correctness is unaffected; only execution time grows. Example: a compiler killed and restarted produces the same binary, just later.

### Livelock
- Recovery may lead back to the same impasse soon after. Livelock is not caused only by recovery: dining philosophers using **two-phase locking in perfect synchronicity** (pick up one, fail to get the other, put it down, repeat) never eat.
- On a general-purpose OS, perfect lock-step is unlikely (timing fluctuations, interrupts, the scheduler). But with **long-running jobs** (hours), the cycle of deadlock, detection, recovery and deadlock again can repeat.
- **Livelock is harder to detect than deadlock.** In deadlock, threads are known to be blocked, and a debugger shows where. In livelock, threads appear to be running and working, but no work gets done.
- Mitigation: **limit the number of retries**, then switch strategy or involve an operator.

---

## L20 — Advanced Concurrency Problems

**Overview.** Three problems solved with semaphores and the **scoreboard pattern** (shared state variables, protected by a mutex, that every thread inspects to decide what to do). The problems are the **Pizza Makers** problem (Cigarette Smokers in [lbs]), the **Barbershop** problem (Dijkstra), and **Escape from Hoth**, which leads into **Building H₂O**. Each is analyzed for deadlock and starvation.

### Pizza Makers (Cigarette Smokers)
- A pizza needs dough, sauce and cheese. Contestant A has unlimited **dough**, B unlimited **sauce**, C unlimited **cheese**. Each needs the other two ingredients.
- The host puts out **two different random ingredients** at the start and each time he is signalled, and posts on each ingredient's semaphore (for example, cheese and sauce means post(cheese) and post(sauce)).
- Contestants should signal the host only when they actually need ingredients. Principles: resources are requested only when needed, processes take only what they need, and threads wake up only when they can do something useful.
- Variants: **impossible** (you can't modify the host *and* can't use `if` statements); **trivial** (the host tells contestants whose turn it is, which is unrealistic because the host knows too much); **interesting** (you just can't control the host).

**Naive attempt.** All semaphores start at 0 except **`host = 1`**.
```
Contestant A        Contestant B        Contestant C
wait( sauce )       wait( dough )       wait( sauce )
get_sauce()         get_dough()         get_sauce()
wait( cheese )      wait( cheese )      wait( dough )
get_cheese()        get_cheese()        get_dough()
make_pizza( )       make_pizza( )       make_pizza( )
post( host )        post( host )        post( host )
```
**Fails with deadlock:** the host puts out sauce and dough. B takes the dough and A takes the sauce, so both block forever. The root cause is that a contestant can't check what's on the table (semaphores can't be inspected) without modifying the host.

**Solution with helpers (scoreboard).** Booleans `dough_present`, `sauce_present` and `cheese_present` all start `false`, protected by semaphore **`mutex` (= 1)**. Per-contestant semaphores **`contestantA`, `contestantB`, `contestantC` start at 0**; ingredient semaphores start at 0; `host = 1`.
```
Helper 1 (sauce)            Helper 2 (dough)            Helper 3 (cheese)
wait( sauce )               wait( dough )               wait( cheese )
wait( mutex )               wait( mutex )               wait( mutex )
if dough_present            if sauce_present            if dough_present
  dough_present = false;      sauce_present = false;      dough_present = false;
  post( contestantC )         post( contestantC )         post( contestantB )
else if cheese_present      else if cheese_present      else if sauce_present
  cheese_present = false;     cheese_present = false;     sauce_present = false;
  post( contestantA )         post( contestantB )         post( contestantA )
else                        else                        else
  sauce_present = true;       dough_present = true;       cheese_present = true;
end if                      end if                      end if
post( mutex )               post( mutex )               post( mutex )
```
(sauce+dough → C, sauce+cheese → A, dough+cheese → B.) The first helper to run finds everything false and just sets its flag. The second helper sees the flag and signals the right contestant.
```
Contestant A          Contestant B          Contestant C
wait( contestantA )   wait( contestantB )   wait( contestantC )
get_sauce()           get_dough()           get_sauce()
get_cheese()          get_cheese()          get_dough()
make_pizza( )         make_pizza( )         make_pizza( )
post( host )          post( host )          post( host )
```
Contestants still tell the host to put out more.

**Generalized version: the host puts out ingredients periodically without being signalled.**
1. Remove `post( host )` from the contestants.
2. Replace the booleans with **integer counters `num_dough`, `num_sauce`, `num_cheese` (start 0)**: `if num_dough > 0 { num_dough--; post(contestantC) } else if num_cheese > 0 { num_cheese--; post(contestantA) } else num_sauce++`, and similarly for the other helpers.

This is the **"scoreboard" pattern** [lbs]: shared state variables visible to all threads, inspected to decide how to act.

### Barbershop Problem (Dijkstra; variant in [osc])
- A waiting area with **n chairs** plus one barber chair. With no customers, the barber sleeps. If all chairs are occupied, an arriving customer leaves. If the barber is busy but there is a free chair, the customer sits. If the barber is asleep, the customer wakes him.
- Customers call `get_hair_cut()`, and **exactly one** thread calls it at a time. The barber calls `cut_hair()`. A full shop means the customer `return`s. No loops are needed.
- **Variables:** `customers` (int) = **0**; `mutex` = **1**; semaphores **`customer` = 0** and **`barber` = 0**.
```
Customer                         Barber
wait( mutex )                    wait( customer )
if customers == n+1              signal( barber )
    signal( mutex )              cut_hair()
    return
end if
customers++
signal( mutex )

signal( customer )
wait( barber )
get_hair_cut()

wait( mutex )
customers--
signal( mutex )
```
- **n+1** = n waiting chairs plus the one in the barber chair.
- **Trap:** a customer leaving because the shop is full **must unlock `mutex` before returning**, or no more customers can ever enter.
- `signal(customer)` both wakes a sleeping barber and counts the waiting customers.
- **Deadlock?** No. There is no nested-wait pattern, and no customer can block waiting on another customer or on the barber indefinitely. **Starvation?** No. The waiting area is bounded, so the wait is finite, though possibly long.
- Lesson: services have finite capacity. When overloaded, tell clients so they can retry later or go elsewhere; turning away frustrated customers beats making them wait forever.

### Escape from Hoth (warm-up for H₂O)
- A transport must launch with a **pair of X-Wing fighters, which count as one unit**. Whichever side is ready first waits for the other. Only one group launches at a time, and the next group must wait until the **transport** finishes `launch()`.
- Variables: ints **`fighters`, `transports`** (ready counts). **Semaphores: `mutex = 1`, `fighter_queue = 0`, `transport_queue = 0`.**
```
Fighters                       Transport
wait( mutex )                  wait( mutex )
if transports > 0              if fighters > 0
  transports--                   fighters--
  post( transport_queue )        signal( fighter_queue )
else                           else
  fighters++                     transports++
  post( mutex )                  post( mutex )
  wait( fighter_queue )          wait( transport_queue )
end if                         end if
launch()                       launch()
                               post( mutex )
```
- **Trap (why it is still correct):** fighters do *not* post on `mutex` when a transport is already waiting. That is fine, because **the transport posts on `mutex` unconditionally after `launch()`**. The `mutex` does two jobs: it protects the counters, and it ensures **only one group calls `launch()` at a time**. The mutex is effectively handed off from the arriving thread to the transport.
- **No deadlock:** there are no nested waits, and each thread posts `mutex` before waiting on its queue. A thread blocks only if no partner is ready yet. **No starvation** if the numbers of fighters and transports are appropriate.

### Building H₂O
- Thread types `oxygen()` and `hydrogen()`. A water molecule needs 2 H and 1 O. A **group rendezvous / barrier** makes each thread wait until the right mix is present. Each thread calls `bond()`. **All threads of one molecule must call `bond()` before any thread of the next molecule.**
- An O arriving alone waits for 2 H. An H arriving alone waits for 1 O and 1 more H. Threads need not know which partners they get.
- **Initial values:** `oxygen = 0`, `hydrogen = 0`, `barrier_count = 0`, **`barrier_N = 3`**; `barrier_mutex` is a pthread mutex; **`turnstile` = 0**; **`bond_s` = 1** (used like a mutex); **`oxygen_queue` = 0**, **`hydrogen_queue` = 0** (the queues start "locked").
```c
void barrier_enter( ) {
  pthread_mutex_lock( &barrier_mutex );
  barrier_count++;
  if ( barrier_count == barrier_N ) {
    sem_post( &turnstile );
  }
  pthread_mutex_unlock( &barrier_mutex );
  sem_wait( &turnstile );
  sem_post( &turnstile );
}
void barrier_exit( ) {
  pthread_mutex_lock( &barrier_mutex );
  barrier_count--;
  if ( barrier_count == 0 ) {
    sem_wait( &turnstile );
  }
  pthread_mutex_unlock( &barrier_mutex );
}
void* oxygen( void* ignore ) {
  sem_wait( &bond_s );
  oxygen++;
  if( hydrogen >= 2 ){
    sem_post( &hydrogen_queue );
    sem_post( &hydrogen_queue );
    hydrogen -= 2;
    sem_post( &oxygen_queue );
    oxygen--;
  } else {
    sem_post( &bond_s );
  }
  sem_wait( &oxygen_queue );
  bond();
  barrier_enter();
  barrier_exit();
  sem_post( &bond_s );   /* notes say &bond: [NOTES TYPO]; the slides have &bond_s */
  pthread_exit( NULL );
}
void* hydrogen( void* ignore ) {
  sem_wait( &bond_s );
  hydrogen++;
  if( hydrogen >= 2 && oxygen >= 1 ) {
    sem_post( &hydrogen_queue );
    sem_post( &hydrogen_queue );
    hydrogen -= 2;
    sem_post( &oxygen_queue );
    oxygen--;
  } else {
    sem_post( &bond_s );
  }
  sem_wait( &hydrogen_queue );
  bond();
  barrier_enter();
  barrier_exit();
  pthread_exit( NULL );
}
```
- `main` uses `sem_init(&turnstile,0,0)`, `sem_init(&bond_s,0,1)`, `sem_init(&oxygen_queue,0,0)` and `sem_init(&hydrogen_queue,0,0)`, and destroys everything after the threads finish.
- A thread may release threads that were waiting ahead of it (for example, a second O releases the first O). That's fine: any O is as good as any other.
- After `bond()`, `barrier_enter(); barrier_exit();` back-to-back make all three threads finish `bond()` before any of them leaves.
- **Why only oxygen posts `bond_s` at the end (exam trap):** when an arriving thread can't complete a molecule, it posts `bond_s` immediately. When it *can* complete one, `bond_s` stays held (as with the fighters' mutex), and **exactly one thread of that molecule must post it before leaving**. Water has exactly one O, so oxygen gets the job. **If hydrogen did it, `bond_s` might be posted twice.**

---

## L21 — Condition Variables, Monitors, Atomic Types

**Overview.** Condition variables synchronize based on **the value of data**, like an "event", instead of polling. They support signalling one waiter or broadcasting to all. Monitors package shared data with its synchronization (Java `synchronized`). Atomic operations (GCC `__sync_*` builtins) avoid locking for single-variable updates. Also covers spinlocks and reader-writer spinlocks.

### Condition variables
- Instead of repeatedly locking a mutex, checking a variable, and unlocking, a CV avoids constant polling. Think of it as an **event**, like a hardware interrupt instead of polling.
- **An event is similar to, but slightly different from, a counting semaphore.** When an event occurs you can **signal one** waiting thread or **broadcast to all** waiting threads [mte241].
```c
pthread_cond_init( pthread_cond_t *cv, pthread_condattr_t *attributes );
pthread_cond_wait( pthread_cond_t *cv, pthread_mutex_t *mutex );
pthread_cond_signal( pthread_cond_t *cv );
pthread_cond_broadcast( pthread_cond_t *cv );
pthread_cond_destroy( pthread_cond_t *cv );
```
- Default attributes (NULL) are fine for this course.
- **Mutex relationship:** "Condition variables are **always used in conjunction with a mutex**." `pthread_cond_wait(cv, mutex)` **should be called only while the mutex is locked**. It **automatically releases the mutex while it waits**. When the condition is signalled, **the mutex is automatically locked again** before the thread proceeds. **The programmer then unlocks the mutex** when finished. Failing to lock before and unlock after causes problems.
- **`pthread_cond_signal`** wakes a waiter on that CV. **`pthread_cond_broadcast`** signals **all** threads waiting on that CV. Broadcast is what makes CVs more interesting than the earlier signalling pattern.

**Example (verbatim core; from [pthreads]):**
```c
#define NUM_THREADS  3
#define COUNT_LIMIT 12
int count = 0;
pthread_mutex_t count_mutex;
pthread_cond_t count_threshold_cv;

void* inc_count( void* arg ) {
  for (int i = 0; i < 10; i++ ) {
    pthread_mutex_lock( &count_mutex );
    count++;
    if ( count == COUNT_LIMIT ) {
      printf( "Condition Fulfilled!\n" );
      pthread_cond_signal( &count_threshold_cv );
      printf( "Sent signal.\n" );
    }
    pthread_mutex_unlock( &count_mutex );
  }
  pthread_exit( NULL );
}
void* watch_count( void *arg ) {
  pthread_mutex_lock( &count_mutex );
  while ( count < COUNT_LIMIT ) {
    pthread_cond_wait( &count_threshold_cv, &count_mutex );
    printf( "Watcher has woken up.\n" );
    /* Do something useful here now that condition is fulfilled. */
  }
  pthread_mutex_unlock( &count_mutex );
  pthread_exit( NULL );
}
/* main: init mutex and cv; create 1 watch_count + 2 inc_count threads; join all; destroy mutex and cv */
```
- **Why a `while` loop around the wait:** the notes don't explain it. From the code, the watcher re-checks `count < COUNT_LIMIT` after each wakeup, and checks *before* waiting. That second check matters: if the count already reached 12 before the watcher ran, it never waits at all, which avoids the lost-wakeup problem below. **[NOT IN NOTES]**: the standard reason, spurious wakeups (and another thread changing the state between the signal and the reacquire), is never mentioned in L21.
- **Lost wakeup problem:** "if a thread signals a condition variable ... but no thread is waiting for that event, the event is **lost**." It is (almost always) a **logical error to signal or broadcast before some thread is waiting**. Sometimes it is acceptable: a broadcast that nobody cares about is fine. **Key difference from a semaphore:** a semaphore post is remembered (the counter increments), but a CV signal with no waiter is not.

**Barrier with broadcast** (the simple one-phase barrier on the left, the CV version on the right):
```
1. wait( mutex )              1. wait( mutex )
2. count++                    2. count++
3. if count == n              3. if count < n
4.     post( barrier )        4.     cond_wait( barrier, mutex )
5. end if                     5. else
6. post( mutex )              6.     cond_broadcast( barrier )
7. wait( barrier )            7. end if
8. post( barrier )            8. post( mutex )
```
- "The wait takes place before the post on mutex. That looks strange": it is OK because **waiting on the CV gives up the mutex**. The last thread doesn't wait; it knows it's last and broadcasts.
- One broadcast replaces the chain of n post/wait "turnstile" calls. Signalling n times in a for loop "mostly defeats the purpose".
- C version (slides; the notes' version has a [NOTES TYPO] of `while (...) {...} else {...}`, which is not valid C):
```c
void barrier( ) {
  pthread_mutex_lock( &lock );
  count++;
  if ( count < NUM_THREADS ) {
    pthread_cond_wait( &cv, &lock );
  } else {
    pthread_cond_broadcast( &cv );
  }
  pthread_mutex_unlock( &lock );
}
```
The slides ask "Will this work?" The notes' answer: every thread waits until the last arrives, and broadcast wakes all the rest.

### Monitors
- A **monitor** is a higher-level synchronization construct built from a CV. It **packages shared data together with the operations on that data**, like a class in OOP, so programmers **don't code the synchronization directly** and are less likely to make errors.
- Motivating bug: an early `return` inside a locked region leaves the mutex locked:
```c
void foo( ) {
  pthread_mutex_lock( &l );
  /* Read some data */
  if ( condition ) {
    printf( "Cannot continue due to reasons...\n" );
    return;              /* BUG: exits without unlocking l */
  }
  /* More stuff */
  pthread_mutex_unlock( &l );
}
```
Real functions are hundreds of lines long, so this is easy to miss.
- **Java `synchronized`:** a `synchronized` method has a lock around it. Only one thread can be inside it **per instance**; others wait in the lock's **entry set** (the set of threads waiting for the lock) [osc]. A `synchronized( object ) { ... }` block acquires the lock on entry and releases it **automatically** on exit.
- Monitors are common in OO languages because encapsulation (`private`) makes it easier to force all access through the monitor, but they are not limited to Java.

### Atomic types (GCC builtins)
- Motivation: `lock; shared_var++; unlock;` is correct but has high overhead if done frequently. It is like test-and-set for increments.
- **GCC provides operations guaranteed to execute atomically**. Where possible they compile to **uninterruptible hardware instructions**; otherwise a locking function is used.
- The kernel has **`atomic_t`**, but it is **not for use outside the kernel**.
- These builtins are **GCC-specific, not portable**. **C11 introduced atomic types into the language standard** (the notes give no API).
- `type` stands for a real type such as `int`. **Valid types are integral or pointer types of 1, 2, 4, or 8 bytes.**
```c
type __sync_lock_test_and_set( type *ptr, type value );   /* atomically assigns value; returns OLD value */
bool __sync_bool_compare_and_swap( type *ptr, type oldval, type newval );
type __sync_val_compare_and_swap( type *ptr, type oldval, type newval );
/* swap only if current value matches oldval (the second argument) */

/* operate, return OLD value */
type __sync_fetch_and_add / _sub / _or / _and / _xor / _nand ( type *ptr, type value );
/* operate, return NEW value */
type __sync_add_and_fetch / sub_ / or_ / and_ / xor_ / nand_and_fetch ( type *ptr, type value );
```
- **Trap:** `__sync_lock_test_and_set` is badly named. It conflicts with the hardware test-and-set instruction, but it simply **atomically sets** the value and returns the old one.
- **Trap: "fetch_and_X" returns the old value; "X_and_fetch" returns the new value.**
- **Reads:** x86 has **no atomic read operation**, but a normal read of **32-bit-aligned data is atomic on x86**. This is implementation-specific behaviour, and you might read a stale value. To be sure you have the latest value, **add or subtract 0** with one of the functions above, which is also more portable. For true portability use **C11 or a semaphore/mutex**.
- **Trap: atomics don't compose.**
```c
struct point { volatile int x; volatile int y; };
__sync_lock_test_and_set( p1->x, 0 );  __sync_lock_test_and_set( p1->y, 0 );
/* elsewhere */
__sync_lock_test_and_set( p1->x, 25 ); __sync_lock_test_and_set( p1->y, 30 );
```
Each set is atomic, but the pair is not. A reader can see **(25, 0)**, and interleaved writes of (10, 15) can leave **(10, 30)**. **When several writes must happen as a "package", use a mutex.**

### Spinlocks (Linux)
- `spin_lock( &lock ) /* CS */ spin_unlock( &lock )`. The thread **constantly retries** instead of blocking. Implementation: an integer that is 0 when free; set it to 1 to take the lock, and spin while it is nonzero.
- This is inefficient in general. It is **worth it only when the expected wait is less than the time to block the process, switch to another, and unblock it later** [osi].
- **Reader-writer spinlocks:** multiple readers or one writer. Implemented as a **24-bit reader counter plus an unlock flag**:
| Counter | Flag | Meaning |
|---|---|---|
| 0 | 1 | Released and available |
| 0 | 0 | Acquired for writing |
| n > 0 | 0 | Acquired for reading by n threads |
| n > 0 | 1 | Invalid state |

---

## L22 — Of Asgard & Hel (Valgrind / Memcheck / Helgrind)

**Overview.** Valgrind (pronounced "-grinned"; the gate to Valhalla) and Helgrind (the gate to Hel) are dynamic analysis tools for C/C++. The program runs under the tool's "supervision": it is **dramatically slower** ("absolute murder on performance") but catches errors. **Compile with `-g`** so stack traces are useful. The lecture is mostly demonstrations; Cachegrind is also mentioned.

### Valgrind / Memcheck
- Valgrind is the project name. **By default it runs the memcheck tool.** Memcheck examines **all memory reads and writes** and **intercepts every `malloc`/`free` and `new`/`delete`**.
- **Detects:**
  - Accessing **uninitialized memory**
  - **Reading off the end of an array**
  - **Memory leaks** (failing to free allocated memory)
  - **Incorrect freeing** (double free, or mismatched free)
  - **Incorrect use of C standard functions like `memcpy`**
  - **Using memory after it's been freed**
  - **Asking for an invalid number of bytes in an allocation** (for example, negative)
- Errors are reported to the console as they occur. The ideal output is: `==8476== All heap blocks were freed -- no leaks are possible` (8476 is the PID). This is unrealistic for anything but small programs.
- **`--leak-check=full`** shows where leaked memory was **allocated** (the file and line of the `malloc`). **It can't tell you where the `free` should go.**
- **Leak summary categories (Valgrind FAQ):**
  - **Definitely lost**: a clear memory leak. Fix it.
  - **Indirectly lost**: a problem with a pointer-based structure (for example, the head of a linked list is lost, so the rest is indirectly lost). **Fixing the definitely-lost items usually clears the indirectly-lost ones.**
  - **Possibly lost**: leaking, unless weird things are happening with pointers into the *middle* of a block.
  - **Still reachable**: still allocated and could have been freed, but references to it exist, so it wasn't lost.
  - **Suppressed**: errors the tool was configured to ignore.
- **Learn what to ignore.** Some reports come from thread creation or a library. Check whether there's a cleanup call you forgot; if not, the problem may be beyond your control. Use judgement.

**code-examples/memerrors.c** (`gcc -g -std=c99 -o memerrors memerrors.c`; `valgrind --leak-check=full ./memerrors 5`). It builds a linked list with `insert` (malloc at the tail) and never frees it. Expected reports, which I inferred from the code (the notes don't list them):
- As-is: the list is leaked. The head node is **definitely lost** and the other nodes are **indirectly lost**. Valgrind points at the `malloc` in `insert()`.
- Uncommenting the loop `for(i<n) remove(list);` frees every node. The last call frees `head` itself, so `list` dangles.
- Then uncommenting the extra `remove(list);` gives a **read of freed memory (invalid read / use after free)** and a **double free (invalid free)**.
- The commented array block `while(i++ < n) a[i] = i;` writes `a[1]..a[n]`. `a[n]` is **one past the end, an invalid write of size 4** (off-by-one). Without `free(a)`, the array is a **definitely lost** leak.

### Helgrind (`valgrind --tool=helgrind ./prog`)
- **Purpose:** detect **errors in the use of POSIX pthreads**. It is a "tool for improving performance" in that it helps you parallelize safely ("fast and wrong is less useful than slow and correct"). **It cannot prove your program correct**, only catch common problems.
- **Three error categories:**
  1. **Misuses of the pthreads API.** Examples: **unlocking a mutex that is unlocked**; **deallocation of memory with a locked mutex in it**; **thread exit while holding a lock**; and many more.
  2. **Lock ordering problems** (potential deadlock). This is the P/Q `wait(a); wait(b)` vs `wait(b); wait(a)` pattern. Helgrind **builds a directed graph of lock acquisitions**. When a thread acquires a lock, it checks for a **cycle**; a cycle means potential deadlock. It reports **the first order seen as the "correct" one** and the other as "incorrect". All that matters is **consistency**: you may change either order to match the other.
  3. **Data races.** Helgrind watches threading primitives (lock, unlock, signal/post, wait, ...) and adds **anything that implies an ordering between events to a directed acyclic graph** of dependencies. If **memory is accessed by two threads with no path in the DAG ordering the accesses**, it reports a race. **At least one access must be a write** (read-after-read is not a dependency).
- **`--read-var-info=yes`** asks Helgrind to name variables, for example:
  ```
  ==10454== Location 0x60104c is 0 bytes inside global var "var"
  ==10454== declared at datarace.c:3
  ```
- Helgrind tells you *where* the problem is, not *how to fix it*. You decide which synchronization (semaphore, mutex, CV) to add.

**code-examples/threrrors.c** (`gcc -g -std=c99 -o threrrors threrrors.c -pthread`; `valgrind --tool=helgrind ./threrrors`). Issues by category, inferred from the code:
- **Data race:** `global = 1` in `threadA` and `global = 2` in `threadB`, written with no lock (two writes, no ordering).
- **Lock order:** `threadA` locks `mutexA` then `mutexB`; `threadB` locks `mutexB` then `mutexA`. That's a cycle in the lock graph, a potential deadlock that can also really deadlock at runtime.
- **API misuse:** `threadB` calls `pthread_exit` **while holding `mutexB` and `mutexA`** (it never unlocks). `main` calls **`pthread_mutex_destroy(&mutexA)` twice** and never destroys `mutexB`. It may also destroy a mutex that is still locked.

**code-examples/datarace.c.** The worker thread does `global++` 1000 times under `lock`. `main` does `printf("Global = %d\n", global)` 10000 times **without taking the lock**. That is a race between main's unsynchronized **read** and the worker's **write**: the lock on only one side doesn't order the accesses. Helgrind with `--read-var-info=yes` reports it against global var "global". (Also, `run()` has no `return`.)

---

## Likely exam traps and misconceptions (as the notes warn)
1. **A cycle in a RAG does not always mean deadlock.** It does with single-instance resources. With multi-instance resources, a cycle means deadlock is only *possible* (rag3). No cycle always means no deadlock. In a **wait-for graph** (single instance), a cycle exists **iff** there is deadlock.
2. **Conditions 1–3 make deadlock possible; condition 4 (circular wait) must also hold for it to happen.** Prevention attacks 1–3; resource ordering attacks 4 (presented as avoidance in L18).
3. **An unsafe state is not a deadlock.** Safe means no deadlock; unsafe means deadlock is *possible*, because the analysis is worst-case.
4. Prevention by breaking hold-and-wait or no-preemption only makes deadlock **less likely**, not impossible (some resources, like memory or printers, can't be released or preempted). Removing mutual exclusion is "worse than the disease".
5. **Two-phase locking can't use blocking `wait`**: you need `trylock`/`sem_trywait`. **`trylock` returns 0 on success**, so always check it. `sem_trywait` returns **-1 with `errno = EAGAIN`**. Two-phase locking can **livelock**.
6. Banker's algorithm: when several processes qualify, **the choice doesn't matter** (A never shrinks). A request is granted only if a **what-if** check finds the result safe; otherwise it is deferred or denied. It is **"utterly useless" in practice**.
7. Detection: **unmarked processes at the end are deadlocked**; with no deadlock the **final A = E**. Detection is **conservative** (it may kill innocents). Runtimes are Θ(n²) for a wait-for graph and Θ(m·n²) for the general algorithm.
8. Victim selection **favours older processes (young ones are killed)**. The victim **need not be part of the deadlock**. Count previous victimizations **to prevent starvation**.
9. **Livelock is harder to detect than deadlock**: threads look busy. Limit retries.
10. Hoth and H₂O: the "missing" post on `mutex` or `bond_s` is **intentional**, because the lock is handed to the group and released exactly once (by the transport, or by the single oxygen). Barbershop: **unlock `mutex` before `return`**; the capacity check is `n+1`.
11. **CV signal with no waiter is lost** (lost wakeup), unlike a semaphore post. Call `pthread_cond_wait` **only with the mutex locked**; it releases the mutex while waiting and reacquires it before returning.
12. **`fetch_and_op` returns the old value; `op_and_fetch` returns the new value.** `__sync_lock_test_and_set` just sets atomically. Atomic ops on separate fields don't make a multi-field update atomic, so use a mutex.
13. x86 reads of 32-bit-aligned data are atomic, but that is implementation-specific and may be stale. Add 0 atomically, or use C11 or a mutex.
14. Memcheck's `--leak-check=full` shows **where memory was allocated, not where to free it**. Fix **definitely lost** first; indirectly lost usually follows. Helgrind treats the **first lock order seen as "correct"**, and only consistency matters. A race needs **at least one write**. Helgrind **cannot prove correctness**. Compile with **`-g`**.

---


---

