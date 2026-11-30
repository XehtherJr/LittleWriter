# Windows-only, default-on key counter. Never prints a key code, character, title or app name.
# Each eligible virtual-key keydown emits only "+"; Backspace/Delete emit "-".
# Layout/input-method differences, paste, and dictation can affect estimates.
# Electron ignores events while either LittleWriter window is focused.
param([switch]$ValidateOnly, [switch]$SelfTest)
$ErrorActionPreference = 'Stop'
Add-Type -ReferencedAssemblies System.Windows.Forms -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Windows.Forms;
public class LittleWriterCounter {
  private const int WH_KEYBOARD_LL = 13;
  private const int WM_KEYDOWN = 0x0100, WM_KEYUP = 0x0101;
  private const int WM_SYSKEYDOWN = 0x0104, WM_SYSKEYUP = 0x0105;
  private static readonly HashSet<int> Down = new HashSet<int>();
  private static readonly HookProc Callback = Handle;
  private static IntPtr hook = IntPtr.Zero;
  private static int selfPresses = 0, selfDeletes = 0;
  [DllImport("user32.dll")] private static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extraInfo);
  private delegate IntPtr HookProc(int code, IntPtr msg, IntPtr data);
  [StructLayout(LayoutKind.Sequential)] private struct KeyData { public int vkCode; public int scanCode; public int flags; public int time; public IntPtr extraInfo; }
  [DllImport("user32.dll", SetLastError=true)] private static extern IntPtr SetWindowsHookEx(int id, HookProc proc, IntPtr module, uint thread);
  [DllImport("user32.dll")] private static extern bool UnhookWindowsHookEx(IntPtr hook);
  [DllImport("user32.dll")] private static extern IntPtr CallNextHookEx(IntPtr hook, int code, IntPtr msg, IntPtr data);
  [DllImport("user32.dll")] private static extern short GetAsyncKeyState(int vk);
  [DllImport("kernel32.dll", CharSet=CharSet.Auto)] private static extern IntPtr GetModuleHandle(string name);
  private static bool Held(int vk) { return (GetAsyncKeyState(vk) & 0x8000) != 0; }
  // These are virtual-key categories, not decoded characters. OEM/102 covers
  // common international punctuation positions without observing generated text.
  private static bool Printable(int vk) {
    return (vk >= 0x30 && vk <= 0x5A) || (vk >= 0x60 && vk <= 0x6F) ||
           (vk >= 0xBA && vk <= 0xC0) || (vk >= 0xDB && vk <= 0xE2) ||
           vk == 0x20 || vk == 0x0D;
  }
  private static IntPtr Handle(int code, IntPtr msg, IntPtr data) {
    if (code >= 0) {
      int vk = Marshal.PtrToStructure<KeyData>(data).vkCode;
      int action = msg.ToInt32();
      if (action == WM_KEYUP || action == WM_SYSKEYUP) Down.Remove(vk);
      if ((action == WM_KEYDOWN || action == WM_SYSKEYDOWN) && Down.Add(vk)) {
        // Don't treat shortcuts or keyboard navigation as writing.
        if (!Held(0x11) && !Held(0x12) && !Held(0x5B) && !Held(0x5C)) {
          if (Printable(vk)) { selfPresses++; Console.WriteLine("+"); }
          else if (vk == 0x08 || vk == 0x2E) { selfDeletes++; Console.WriteLine("-"); }
        }
      }
    }
    return CallNextHookEx(hook, code, msg, data);
  }
  public static void Run(bool selfTest) {
    using (var process = Process.GetCurrentProcess())
    using (var module = process.MainModule) {
      hook = SetWindowsHookEx(WH_KEYBOARD_LL, Callback, GetModuleHandle(module.ModuleName), 0);
    }
    if (hook == IntPtr.Zero) throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
    Console.WriteLine("READY");
    Timer testTimer = null;
    if (selfTest) {
      int stage = 0;
      testTimer = new Timer();
      testTimer.Interval = 400;
      testTimer.Tick += (sender, args) => {
        if (stage == 0) {
          keybd_event(0x41, 0, 0, UIntPtr.Zero); keybd_event(0x41, 0, 2, UIntPtr.Zero);
        } else if (stage == 1) {
          keybd_event(0xE2, 0, 0, UIntPtr.Zero); keybd_event(0xE2, 0, 2, UIntPtr.Zero);
        } else if (stage == 2) {
          keybd_event(0x08, 0, 0, UIntPtr.Zero); keybd_event(0x08, 0, 2, UIntPtr.Zero);
        } else { testTimer.Stop(); Application.ExitThread(); }
        stage++;
      };
      testTimer.Start();
    }
    try { Application.Run(); if (selfTest) { if (selfPresses < 2 || selfDeletes == 0) throw new Exception("Synthetic standard/OEM key events were not observed by the hook."); Console.WriteLine("SELFTEST_OK"); } }

    finally { UnhookWindowsHookEx(hook); }
  }
}
'@
if (-not $ValidateOnly) { [LittleWriterCounter]::Run([bool]$SelfTest) }
