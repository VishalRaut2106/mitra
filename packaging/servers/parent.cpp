#include <thread>

#ifdef _WIN32
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>
#else
#include <cerrno>
#include <sys/stat.h>
#include <unistd.h>
#endif

namespace {

// Exit immediately when the parent process closes or breaks the stdin pipe
// (including on a crash or SIGKILL) so no server stays running orphaned.
struct ParentPipeWatcher {
  ParentPipeWatcher() {
#ifdef _WIN32
    HANDLE input = GetStdHandle(STD_INPUT_HANDLE);
    if (input == nullptr || input == INVALID_HANDLE_VALUE) return;
    if (GetFileType(input) != FILE_TYPE_PIPE) return;
    std::thread([input]() {
      char buf[64];
      DWORD read = 0;
      while (ReadFile(input, buf, sizeof(buf), &read, nullptr) && read > 0) {}
      ExitProcess(0);
    }).detach();
#else
    struct stat st {};
    if (fstat(STDIN_FILENO, &st) != 0 || !S_ISFIFO(st.st_mode)) return;
    std::thread([]() {
      char buf[64];
      for (;;) {
        const ssize_t n = read(STDIN_FILENO, buf, sizeof(buf));
        if (n > 0) continue;
        if (n < 0 && errno == EINTR) continue;
        _exit(0);
      }
    }).detach();
#endif
  }
};

const ParentPipeWatcher opensky_parent_pipe_watcher{};

}  // namespace
