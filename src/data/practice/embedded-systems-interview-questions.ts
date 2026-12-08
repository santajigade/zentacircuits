// Embedded systems interview questions: model answers grouped by unit, shown by src/components/tools/QAList.astro.
// Every number in an answer is computed below with src/sim/embedded-systems-interview-questions.js, and
// scripts/test-sims.mjs recomputes the same values independently, so a wrong figure fails the build.
// a = answer blocks: a string is a paragraph, { m } is a formula line, { code } is a short C snippet.
import * as E from '../../sim/embedded-systems-interview-questions.js';
const n = E.num;

export type Block = string | { m: string } | { code: string };
export type QA = { id: string; u: string; q: string; a: Block[]; tags?: string[] };
const c = (...lines: string[]) => ({ code: lines.join('\n') });

export const UNITS: { id: string; name: string }[] = [
  { id: 'c', name: 'Embedded C' },
  { id: 'mcu', name: 'Microcontroller architecture' },
  { id: 'irq', name: 'Interrupts and timers' },
  { id: 'bus', name: 'UART, SPI, I2C and CAN' },
  { id: 'rtos', name: 'RTOS' },
  { id: 'hw', name: 'Hardware, power and debugging' },
];

// Worked values used in the answers (and checked again in scripts/test-sims.mjs).
const REG = 0x5a;
const T3 = [{ c: 1, t: 4 }, { c: 2, t: 10 }, { c: 3, t: 20 }];
export const V = {
  reg: REG,
  regBin: E.bin(REG),
  set0: E.hex(E.setBit(REG, 0)),
  clr3: E.hex(E.clearBit(REG, 3)),
  tgl7: E.hex(E.toggleBit(REG, 7)),
  tst4: E.testBit(REG, 4),
  field: E.hex(E.writeField(0x12345678, 8, 4, 0xa, 32), 8),
  pow2: { a: E.isPow2(64), b: E.isPow2(96) },
  pop: E.popcount(0xf0f0),
  le: E.memBytes(0x12345678, 4, true).map((b) => E.hex(b)).join(' '),
  be: E.memBytes(0x12345678, 4, false).map((b) => E.hex(b)).join(' '),
  sBad: E.structLayout([{ name: 'a', size: 1 }, { name: 'b', size: 4 }, { name: 'c', size: 1 }]),
  sGood: E.structLayout([{ name: 'b', size: 4 }, { name: 'a', size: 1 }, { name: 'c', size: 1 }]),
  ring63: E.ringNext(63, 64),
  bitband: E.hex(E.bitband(0x20000300, 2) as number, 8),
  pll: E.pllOut(8e6, 9),
  lat72: E.cyclesToNs(12, 72e6),
  lat48m0: E.cyclesToNs(16, 48e6),
  deb: E.debounceTime(5e-3, 4),
  debAt: E.debounceRun([1, 0, 1, 1, 1, 1, 1], 4),
  pwm1k: E.timerPwm(72e6, 1e3, 1000),
  ccr25: E.ccrFor(0.25, 999),
  pwm20k: E.timerPwm(72e6, 20e3, 3600),
  servo: E.timerPwm(72e6, 50, 20000),
  servoMid: E.ccrForPulse(1.5e-3, 1e6),
  servoMin: E.ccrForPulse(1e-3, 1e6),
  servoMax: E.ccrForPulse(2e-3, 1e6),
  cap: E.captureFreq(1e6, 2500),
  wdt: E.wdtTimeout(32, 1000, 32e3),
  bps: E.uartBytesPerSec(115200),
  byteTime: (10 / 115200) * 1e6,
  b16: E.avrBaud(16e6, 115200),
  b16x: E.avrBaud(16e6, 115200, true),
  b9600: E.avrBaud(16e6, 9600),
  bXtal: E.avrBaud(14.7456e6, 115200),
  spi: [0, 1, 2, 3].map(E.spiMode),
  addrW: E.hex(E.i2cAddrByte(0x68, false)),
  addrR: E.hex(E.i2cAddrByte(0x68, true)),
  i2cFast: E.i2cPullup({ vdd: 3.3, cb: 200e-12, mode: 'fast' }),
  i2cStd: E.i2cPullup({ vdd: 3.3, cb: 200e-12, mode: 'standard' }),
  rise47: E.i2cRise(4.7e3, 200e-12),
  can: E.canBit({ fclk: 8e6, brp: 1, tseg1: 13, tseg2: 2 }),
  canWin: E.canArbitrate([0x123, 0x065, 0x064]),
  canTerm: E.parallel(120, 120),
  u3: E.utilisation(T3),
  rm3: E.rmBound(3),
  rmInf: Math.log(2),
  rt3: E.responseTimes(T3).map((t) => t.r),
  lsb12: E.adcLsb(3.3, 12),
  bat: E.adcVolts(2600, 3.3, 12) * 2,
  os2: E.oversamples(2),
  os4: E.oversamples(4),
  rcFc: E.rcCutoff(10e3, 1e-6),
  avgI: E.avgCurrent(10, 0.05, 1, 0.02),
  days: E.batteryHours(2000, E.avgCurrent(10, 0.05, 1, 0.02)) / 24,
  awake: E.batteryHours(2000, 10) / 24,
};
const ns = (v: number) => n(v, 4);

export const QUESTIONS: QA[] = [
  // ---------- Embedded C ----------
  { id: 'volatile-keyword', u: 'c', q: 'What does the volatile keyword do, and when must you use it?', tags: ['volatile', 'optimisation', 'isr', 'register'], a: [
    'volatile tells the compiler that a variable can change behind its back. So every read must really load it from memory, and every write must really store it. The compiler may not keep a copy in a register.',
    'Use it in three places: memory mapped hardware registers, variables shared between an ISR (interrupt service routine) and the main code, and variables shared between RTOS tasks.',
    c('volatile uint8_t flag = 0;', '', 'void TIM2_IRQHandler(void) { flag = 1; }', '', 'while (!flag) { }  /* reloads flag every pass */'),
    'Without volatile, an optimising compiler may read flag once and loop forever. Add the catch: volatile does not make a read or write atomic, and it is no substitute for a critical section.' ] },
  { id: 'static-keyword', u: 'c', q: 'What are the three uses of static in C?', tags: ['static', 'scope', 'linkage', 'storage'], a: [
    'Inside a function, a static local keeps its value between calls. It lives in RAM for the whole program, not on the stack.',
    'At file level, static on a global variable or a function hides it from other files. The name has internal linkage, so two drivers can both have a static init() without a clash.',
    c('void count_press(void) {', '  static uint16_t presses = 0;  /* set once */', '  presses++;', '}', '', 'static void uart_init(void);  /* file only */'),
    'A good follow up point: a static local is initialised once, before main runs, by the startup code. That is also why a function with a static local is not reentrant.' ] },
  { id: 'bit-set-clear-toggle', u: 'c', q: 'How do you set, clear, toggle and test a bit in a register?', tags: ['bit manipulation', 'mask', 'macro', 'or', 'and', 'xor'], a: [
    'Build a mask with a 1 in the bit you want, then use OR to set, AND with the inverted mask to clear, XOR to toggle, and shift and AND to test.',
    c('#define BIT(n)    (1u << (n))', '#define SET(r, n) ((r) |=  BIT(n))', '#define CLR(r, n) ((r) &= ~BIT(n))', '#define TGL(r, n) ((r) ^=  BIT(n))', '#define TST(r, n) (((r) >> (n)) & 1u)'),
    `Try each one on a register holding ${E.hex(V.reg)}, which is ${V.regBin}:`,
    { m: `SET bit 0 → ${V.set0}` },
    { m: `CLR bit 3 → ${V.clr3}` },
    { m: `TGL bit 7 → ${V.tgl7}` },
    { m: `TST bit 4 → ${V.tst4}` },
    'Write 1u, not 1. Shifting a signed 1 into bit 31 is undefined behaviour on a 32 bit int.' ] },
  { id: 'register-field-write', u: 'c', q: 'How do you change a 4 bit field inside a 32 bit register without touching the other bits?', tags: ['read modify write', 'bit field', 'mask', 'register'], a: [
    'Do a read modify write. Clear the field with an inverted mask, then OR in the new value shifted to the field position.',
    c('/* write 0xA into bits 11 to 8 */', 'reg = (reg & ~(0xFu << 8)) | (0xAu << 8);'),
    `If reg held 0x12345678, it now holds ${V.field}. Only the 6 in bits 11 to 8 changed to A.`,
    'Two catches. The read and the write are separate instructions, so an ISR that changes the same register in between loses its change. And some registers are write 1 to clear, where a read modify write can clear flags by accident. Check the reference manual first.' ] },
  { id: 'power-of-two-check', u: 'c', q: 'How do you check if a number is a power of two, and count its set bits?', tags: ['bit tricks', 'popcount', 'x & (x - 1)'], a: [
    'x & (x − 1) clears the lowest set bit of x. A power of two has exactly one set bit, so the result is zero.',
    c('bool is_pow2(uint32_t x) {', '  return x && !(x & (x - 1));', '}', '', 'unsigned ones(uint32_t x) {', '  unsigned c = 0;', '  while (x) { x &= x - 1; c++; }', '  return c;', '}'),
    `is_pow2(64) is ${V.pow2.a} and is_pow2(96) is ${V.pow2.b}. ones(0xF0F0) returns ${V.pop}, after only ${V.pop} passes of the loop.`,
    'The x check matters: without it, 0 would pass as a power of two.' ] },
  { id: 'endianness-check', u: 'c', q: 'What is endianness, and how do you check it in code?', tags: ['endian', 'little endian', 'big endian', 'byte order'], a: [
    'Endianness is the order in which the bytes of a multi byte value sit in memory. Little endian puts the least significant byte at the lowest address. Big endian puts the most significant byte first.',
    { m: `LE: ${V.le}` },
    { m: `BE: ${V.be}` },
    c('uint32_t x = 0x12345678;', 'uint8_t *p = (uint8_t *)&x;', 'bool little = (*p == 0x78);'),
    'Arm Cortex-M parts are almost always used little endian. Network protocols send big endian (network byte order), so you swap bytes when you build a packet. It also matters when you read a 16 bit sensor value over I2C, MSB first.' ] },
  { id: 'struct-padding', u: 'c', q: 'Why is sizeof a struct often bigger than the sum of its members?', tags: ['padding', 'alignment', 'sizeof', 'packed'], a: [
    'The compiler aligns each member to its natural boundary, so a 4 byte int starts at an address that is a multiple of 4. It adds padding bytes to get there, and pads the end so arrays of the struct stay aligned.',
    c('struct a { char x; int y; char z; };  /* 32 bit */', 'struct b { int y; char x; char z; };'),
    { m: `sizeof(struct a) = ${V.sBad.size}` },
    { m: `sizeof(struct b) = ${V.sGood.size}` },
    `The same 6 bytes of data take ${V.sBad.size} bytes in the first order, with ${V.sBad.padding} bytes of padding, and ${V.sGood.size} in the second. Order members from largest to smallest to save RAM.`,
    'You can remove padding with __attribute__((packed)), but access to unaligned members is slower. A pointer to a packed member can also cause a HardFault on a Cortex-M0, which has no unaligned access.' ] },
  { id: 'const-pointer', u: 'c', q: 'What is the difference between const int *p, int *const p and const int *const p?', tags: ['const', 'pointer', 'read only'], a: [
    'Read the declaration from right to left. The word const applies to whatever sits just to its left, or to its right if nothing is on the left.',
    c('const int *p;        /* data read only */', 'int *const p = &x;   /* pointer fixed */', 'const int *const p;  /* both fixed */'),
    'In firmware, the first form is common for buffers passed to a function that must only read them. The second suits a pointer to a fixed peripheral register.',
    'A related point: const data with a fixed value, such as a lookup table, goes into flash instead of RAM on most microcontroller toolchains. That saves scarce SRAM.' ] },
  { id: 'macro-vs-inline', u: 'c', q: 'Should you use a macro or an inline function?', tags: ['macro', 'inline', 'preprocessor', 'side effect'], a: [
    'A macro is plain text substitution by the preprocessor. It has no type checking, and it evaluates its argument as many times as the argument appears.',
    c('#define SQUARE(x) ((x) * (x))', 'int b = SQUARE(a++);  /* a++ runs twice */', '', 'static inline int square(int x) { return x * x; }'),
    'Two unsequenced a++ in one expression is undefined behaviour in C. A static inline function is type checked, evaluates its argument once, and shows up in the debugger. With optimisation on, it is just as fast.',
    'Keep macros for what only the preprocessor can do: constants used in #if, register addresses, and conditional compilation. When you do write one, put brackets around every argument and around the whole body.' ] },
  { id: 'function-pointer-table', u: 'c', q: 'Where are function pointers used in embedded code?', tags: ['function pointer', 'callback', 'state machine', 'vector table'], a: [
    'A function pointer holds the address of a function, so you can choose at run time which code to call. Three common uses are callbacks from a driver, state machine tables and the interrupt vector table itself.',
    c('typedef void (*state_fn)(void);', 'static const state_fn table[] =', '  { idle, run, fault };', '', 'table[state]();  /* call the current state */'),
    'Declare the table const so it lives in flash and cannot be overwritten by a stray pointer. Always check that the index is in range before you call through the table, because a bad index jumps to a random address.' ] },
  { id: 'avoid-malloc', u: 'c', q: 'Why is malloc usually avoided in embedded firmware?', tags: ['malloc', 'heap', 'fragmentation', 'misra'], a: [
    'A microcontroller has only a few kilobytes of RAM and no memory protection. After many malloc and free calls the heap fragments, and a request can fail even when enough total memory is free.',
    'malloc also takes a different time on each call, which is bad for real time code, and a failure deep in the code is hard to handle safely.',
    'So firmware uses static buffers sized at compile time, or fixed size memory pools. MISRA C, the coding standard used in automotive work, restricts dynamic allocation for these reasons.',
    'If you must use the heap, allocate everything once at start up and never free it. Then the map file shows your real RAM use.' ] },

  // ---------- Microcontroller architecture ----------
  { id: 'harvard-von-neumann', u: 'mcu', q: 'What is the difference between Harvard and von Neumann architecture?', tags: ['harvard', 'von neumann', 'bus', 'architecture'], a: [
    'Von Neumann uses one memory and one bus for both instructions and data. The CPU cannot fetch an instruction and read data at the same time.',
    'Harvard uses separate buses, and often separate memories, for instructions and data, so both can move in the same clock cycle.',
    'AVR and 8051 parts are Harvard machines: flash and RAM are separate address spaces. Arm Cortex-M3 and M4 use separate instruction and data buses but one shared 4 GB address map. That mix is often called modified Harvard.',
    'In short, Harvard gives more speed and von Neumann gives a simpler programming model.' ] },
  { id: 'risc-vs-cisc', u: 'mcu', q: 'Compare RISC and CISC processors with examples.', tags: ['risc', 'cisc', 'arm', '8051', 'load store'], a: [
    'RISC (reduced instruction set computer) uses a small set of simple instructions, most of them one cycle long. Only load and store instructions touch memory; everything else works on registers.',
    'CISC (complex instruction set computer) has many instructions, some of which work directly on memory and take several cycles.',
    'Arm Cortex-M, AVR, PIC and RISC-V are RISC. The 8051 and x86 are CISC.',
    'RISC makes the hardware simpler and the timing easier to predict, which suits pipelines and low power. CISC code can be shorter, which mattered when memory was expensive.' ] },
  { id: 'flash-sram-eeprom', u: 'mcu', q: 'What goes in flash, SRAM and EEPROM on a microcontroller?', tags: ['flash', 'sram', 'eeprom', 'memory', 'endurance'], a: [
    'Flash holds the program and constant data. It keeps its contents without power, but it is erased in pages and wears out.',
    'SRAM holds variables, the stack and the heap. It is fast and can be written any number of times, but it loses everything at power off.',
    'EEPROM holds small settings that change now and then, such as a calibration value. It can be written one byte at a time.',
    'Know the endurance figures. The ATmega328P data sheet rates its flash for 10,000 write and erase cycles and its EEPROM for 100,000. So never write a value to EEPROM inside a fast loop.' ] },
  { id: 'cortex-m-memory-map', u: 'mcu', q: 'Describe the memory map of an Arm Cortex-M microcontroller.', tags: ['memory map', 'cortex-m', 'address', 'peripheral'], a: [
    'Cortex-M has one 4 GB address space split into fixed regions by the architecture, so the same addresses mean the same thing on every vendor\'s chip.',
    { m: '0x00000000  code (flash)' },
    { m: '0x20000000  SRAM' },
    { m: '0x40000000  peripherals' },
    { m: '0xE0000000  system (NVIC)' },
    'The vendor places its flash, RAM and peripheral registers inside these regions. The core\'s own blocks, such as the NVIC (nested vectored interrupt controller) and the SysTick timer, sit in the system control space at 0xE000E000.',
    'Because every peripheral is just an address, a driver writes to it through a volatile pointer.' ] },
  { id: 'reset-sequence', u: 'mcu', q: 'What happens between reset and main() on a Cortex-M?', tags: ['reset', 'startup', 'vector table', 'bss', 'data'], a: [
    'The core reads the first two words of the vector table. Word 0 is loaded into the main stack pointer and word 1 is the address of the reset handler, which it jumps to.',
    c('const uint32_t vectors[] = {', '  (uint32_t)&_estack,       /* initial SP */', '  (uint32_t)Reset_Handler,  /* reset */', '};'),
    'The reset handler then copies initial values of the .data section from flash to RAM, fills .bss with zeros and sets up the clocks, often in SystemInit. The order depends on the vendor startup file. Finally it calls main.',
    'This is why a global that was never initialised reads as zero. If main never runs, check the stack pointer value and the vector table address first.' ] },
  { id: 'bit-banding', u: 'mcu', q: 'What is bit-banding on Cortex-M3 and M4?', tags: ['bit band', 'atomic', 'alias', 'cortex-m3'], a: [
    'Bit-banding maps each bit of the first 1 MB of SRAM and of the peripheral region to its own 32 bit word in an alias region. Writing 1 or 0 to that word sets or clears just that bit in one bus operation, with no read modify write.',
    { m: 'alias = base + off×32 + bit×4' },
    `For bit 2 of SRAM address 0x20000300, the byte offset is 0x300 and the SRAM alias base is 0x22000000, so the alias word is ${V.bitband}.`,
    'It is optional on the M3 and M4 and missing on the M0 and M7, so portable code should not depend on it.' ] },
  { id: 'pll-wait-states', u: 'mcu', q: 'Why does a microcontroller need a PLL and flash wait states?', tags: ['pll', 'clock', 'wait state', 'flash'], a: [
    'A crystal gives a stable but low frequency. A PLL (phase locked loop) multiplies it up to the core clock.',
    { m: `8 MHz × 9 = ${n(V.pll / 1e6)} MHz` },
    'That is the usual setting on an STM32F103 with an 8 MHz crystal.',
    'Flash is slower than the core at that speed, so the CPU must wait extra cycles on each flash read. The STM32F103 reference manual asks for 2 wait states above 48 MHz. Set the wait states before you switch to the fast clock, or the chip reads garbage and crashes.' ] },
  { id: 'dma-use', u: 'mcu', q: 'What is DMA, and when would you use it?', tags: ['dma', 'direct memory access', 'adc', 'uart'], a: [
    'DMA (direct memory access) is a hardware block that copies data between a peripheral and memory without the CPU running an instruction for each byte.',
    'Typical jobs are moving ADC results into a buffer, sending a long UART or SPI message, and filling a DAC from a waveform table.',
    'The CPU sets up the source, destination and count, starts the transfer and goes on with other work or sleeps. An interrupt tells it when half or all of the block is done, which allows double buffering.',
    'Watch for cache coherence on parts with a data cache, such as the Cortex-M7, and mark the buffer volatile or check it only after the done interrupt.' ] },

  // ---------- Interrupts and timers ----------
  { id: 'interrupt-entry', u: 'irq', q: 'What happens when an interrupt fires on a Cortex-M, and how long does it take?', tags: ['interrupt latency', 'stacking', 'nvic', 'tail chaining'], a: [
    'The core finishes or abandons the current instruction, pushes eight registers onto the stack (R0 to R3, R12, LR, PC and xPSR), fetches the handler address from the vector table and starts the ISR.',
    'Because the hardware saves these registers, an ISR can be a plain C function. A Cortex-M3 or M4 takes 12 clock cycles to get there, and a Cortex-M0 takes 16.',
    { m: `12 cycles / 72 MHz = ${ns(V.lat72)} ns` },
    { m: `16 cycles / 48 MHz = ${ns(V.lat48m0)} ns` },
    'These are best case figures with zero wait state memory. If a second interrupt is pending when the first ends, tail chaining skips the pop and push and goes straight to the next handler.' ] },
  { id: 'isr-rules', u: 'irq', q: 'What rules do you follow when writing an ISR?', tags: ['isr', 'interrupt service routine', 'ring buffer', 'rules'], a: [
    'Keep it short: grab the data, clear the flag, set a flag or push into a buffer, and leave. Do the slow work in the main loop or a task.',
    'Never block inside an ISR. No delay loops, no printf, no malloc and no waiting on a mutex.',
    c('void USART1_IRQHandler(void) {', '  rx_buf[head] = USART1->DR;  /* clears RXNE */', '  head = (head + 1) & (RX_SIZE - 1);', '}'),
    `With RX_SIZE = 64, the mask wraps index 63 back to ${V.ring63}, with no slow divide.`,
    'Make shared variables volatile, and clear the interrupt flag, or the ISR will run again the moment it returns.' ] },
  { id: 'nvic-priority', u: 'irq', q: 'How do interrupt priorities work in the NVIC?', tags: ['nvic', 'priority', 'preemption', 'nesting'], a: [
    'Each interrupt gets a priority number, and a lower number means a higher priority. A higher priority interrupt can preempt a running ISR, which is called nesting.',
    'The number of priority bits depends on the chip. STM32 parts with a Cortex-M3 or M4 implement 4 bits, which gives 16 levels. A Cortex-M0 has only 2 bits, which gives 4 levels.',
    'The bits can be split into a preempt priority and a subpriority. Subpriority only decides which pending interrupt runs first; it never preempts.',
    'A classic bug: an RTOS only lets ISRs at or below a set priority call its API. In FreeRTOS that limit is configMAX_SYSCALL_INTERRUPT_PRIORITY.' ] },
  { id: 'shared-variable-race', u: 'irq', q: 'Why can reading a variable shared with an ISR give a wrong value?', tags: ['race condition', 'atomic', 'critical section', 'primask'], a: [
    'On an 8 bit AVR, reading a 32 bit tick counter takes four separate byte loads. If the timer ISR updates the counter between them, you get half old and half new bytes.',
    'The fix is a short critical section: disable interrupts, copy the value, restore interrupts.',
    c('uint32_t primask = __get_PRIMASK();', '__disable_irq();', 'uint32_t copy = ticks;', '__set_PRIMASK(primask);  /* restore */'),
    'Saving and restoring PRIMASK, instead of calling __enable_irq() at the end, keeps the code safe when it is already called with interrupts off. Keep the section a few instructions long, since it adds to the latency of every other interrupt.' ] },
  { id: 'reentrant-function', u: 'irq', q: 'What is a reentrant function?', tags: ['reentrancy', 'reentrant', 'thread safe', 'strtok'], a: [
    'A reentrant function can be interrupted part way through and called again, from an ISR or another task, and both calls still work correctly.',
    'To be reentrant it must work only on its arguments and local variables, not change static or global data without protection, and not call functions that are not reentrant.',
    'strtok is the textbook example of a function that is not reentrant, because it keeps its position in a hidden static pointer. strtok_r takes that pointer as an argument instead.',
    'Floating point printf in many small C libraries is not reentrant either, which is one more reason to keep it out of ISRs.' ] },
  { id: 'polling-vs-interrupt', u: 'irq', q: 'When would you poll a peripheral instead of using an interrupt?', tags: ['polling', 'interrupt', 'latency', 'busy wait'], a: [
    'Polling means the code checks a status flag in a loop. Interrupts let the hardware call your code when something happens.',
    'Polling is fine when the event is expected very soon, such as waiting a few microseconds for an SPI byte to finish, or when events are so frequent that interrupt overhead would cost more than the loop.',
    'Use interrupts for events that come rarely or at random times, such as a key press or a received UART byte, and whenever the CPU should sleep while it waits.',
    'Whichever you choose, always poll with a timeout. A loop that waits forever on a flag hangs the product the day the hardware fails.' ] },
  { id: 'switch-debounce', u: 'irq', q: 'How do you debounce a push button in software?', tags: ['debounce', 'switch bounce', 'button', 'timer'], a: [
    'A mechanical contact bounces open and closed for a few milliseconds when pressed. Read raw, one press looks like several.',
    'A reliable method samples the pin from a timer tick and accepts a new state only after it has stayed the same for several samples in a row.',
    c('static uint8_t hist;', 'hist = (hist << 1) | read_pin();  /* every 5 ms */', 'if ((hist & 0x0F) == 0x0F) pressed = 1;'),
    { m: `5 ms × 4 samples = ${n(V.deb * 1e3)} ms` },
    `For the sample stream 1, 0, 1, 1, 1, 1, the press is accepted at sample ${V.debAt + 1}, after the bounce has stopped. Avoid using a pin interrupt on a bouncing input, since each bounce fires it.` ] },
  { id: 'timer-pwm-values', u: 'irq', q: 'A timer runs from 72 MHz. Set it up for a 1 kHz PWM at 25 % duty.', tags: ['pwm', 'prescaler', 'arr', 'ccr', 'timer', 'stm32'], a: [
    'On an STM32 timer, the PWM frequency is the clock divided by (PSC + 1) and by (ARR + 1). Pick the resolution first: 1000 steps per period means ARR = 999.',
    { m: 'f = fclk / ((PSC+1)(ARR+1))' },
    { m: `PSC = ${V.pwm1k.psc}, ARR = ${V.pwm1k.arr}` },
    { m: `CCR = 0.25 × 1000 = ${V.ccr25}` },
    `The timer ticks at ${n(V.pwm1k.tick / 1e6)} MHz, so the period is 1 ms and the output stays high for 250 µs.`,
    `For a 20 kHz motor drive, above the audible range, use PSC = ${V.pwm20k.psc} and ARR = ${V.pwm20k.arr}, which still gives 3600 duty steps.` ] },
  { id: 'servo-pwm', u: 'irq', q: 'How do you drive a hobby servo from a timer?', tags: ['servo', 'pwm', '50 hz', 'pulse width'], a: [
    'A hobby servo expects a pulse every 20 ms (50 Hz). The pulse width sets the angle: about 1 ms for one end, 1.5 ms for the centre and 2 ms for the other end.',
    `Make the timer tick at 1 MHz so one count is 1 µs. From 72 MHz that needs PSC = ${V.servo.psc}, and ARR = ${V.servo.arr} gives the 20 ms period.`,
    { m: `1.5 ms → CCR = ${V.servoMid}` },
    { m: `1 to 2 ms → CCR ${V.servoMin} to ${V.servoMax}` },
    'Check the servo data sheet for its real limits. Many servos accept a wider range, and driving past the end stop makes them buzz and draw a lot of current.' ] },
  { id: 'input-capture', u: 'irq', q: 'How do you measure the frequency of a signal with a timer?', tags: ['input capture', 'frequency', 'period', 'timer'], a: [
    'Use input capture. On each rising edge the timer copies its counter into a capture register. The difference between two captures is the period in ticks.',
    { m: `1 MHz / 2500 ticks = ${n(V.cap)} Hz` },
    'Handle the counter rolling over: with unsigned 16 bit maths, now − last gives the right answer across one overflow.',
    'For high frequencies, count edges in a fixed gate time instead, because the capture gets too few ticks per period to be accurate.' ] },
  { id: 'watchdog-timer', u: 'irq', q: 'What is a watchdog timer, and where should you refresh it?', tags: ['watchdog', 'wdt', 'iwdg', 'reset'], a: [
    'A watchdog is a counter that resets the microcontroller if the firmware does not refresh it in time. It recovers the product from a hang caused by a bug or a noise spike.',
    { m: 't = prescaler × reload / f' },
    { m: `32 × 1000 / 32 kHz = ${n(V.wdt)} s` },
    'Refresh it in one place in the main loop, only after every task has reported that it ran. Never refresh it from a timer ISR, because the ISR keeps running even when the main code is stuck.',
    'Also read the reset cause register at start up, so you can log that a watchdog reset happened.' ] },

  // ---------- Buses ----------
  { id: 'uart-frame', u: 'bus', q: 'What does a UART frame look like, and how many bytes per second does 115200 baud carry?', tags: ['uart', 'frame', '8n1', 'start bit', 'throughput'], a: [
    'The line idles high. A frame starts with a low start bit, then the data bits, LSB first, an optional parity bit and one or two high stop bits.',
    'The common 8N1 format (8 data bits, no parity, 1 stop bit) sends 10 bits for every byte.',
    { m: `115200 / 10 = ${n(V.bps)} bytes/s` },
    `Each byte takes about ${n(V.byteTime, 3)} µs. UART is asynchronous: there is no clock wire, so both ends must agree on the baud rate.` ] },
  { id: 'uart-baud-error', u: 'bus', q: 'Calculate the baud rate error for 115200 baud from a 16 MHz AVR.', tags: ['baud rate', 'ubrr', 'error', 'avr', 'crystal'], a: [
    'The AVR divides the clock by 16 × (UBRR + 1). Work out UBRR, round it, then find the real baud rate.',
    { m: `16M / (16 × 115200) − 1 = ${n(V.b16.exact, 3)}` },
    { m: `UBRR = ${V.b16.ubrr} → ${Math.round(V.b16.actual)} baud` },
    { m: `error = ${n(V.b16.errPct, 3)} %` },
    `That is too much. Keep the total error under about 2 %. Double speed mode (U2X) divides by 8 and gives UBRR ${V.b16x.ubrr} with ${n(V.b16x.errPct, 3)} %.`,
    `At 9600 baud the same chip is off by only ${n(V.b9600.errPct, 2)} %. A 14.7456 MHz crystal divides exactly, so the error at 115200 is ${n(V.bXtal.errPct)} %.` ] },
  { id: 'uart-spi-i2c', u: 'bus', q: 'Compare UART, SPI and I2C.', tags: ['uart', 'spi', 'i2c', 'comparison', 'serial bus'], a: [
    'UART uses 2 wires (TX and RX), no clock, and connects just two devices. It is the usual choice for a debug console, GPS modules and links between boards.',
    'SPI uses 4 wires (SCLK, MOSI, MISO and a chip select per device). It is full duplex, has no addressing, and runs at tens of MHz, so it suits displays, SD cards and fast ADCs.',
    'I2C uses 2 open drain wires (SDA and SCL) shared by many devices, each with an address. It is slower, at 100 kHz, 400 kHz or 1 MHz, but saves pins, so it suits sensors and EEPROMs.',
    'Then say which one you used in a project and why, because that is usually what the interviewer wants to hear.' ] },
  { id: 'spi-modes', u: 'bus', q: 'What are the four SPI modes?', tags: ['spi', 'cpol', 'cpha', 'clock polarity', 'clock phase'], a: [
    'CPOL sets the idle level of the clock. CPHA sets which edge samples the data: CPHA = 0 samples on the first edge after chip select, CPHA = 1 on the second. Each line below gives the idle level and the sampling edge.',
    ...V.spi.map((s) => ({ m: `Mode ${s.mode}: idle ${s.idle}, ${s.sample} edge` })),
    'Mode 0 and mode 3 are the most common. Read the timing diagram in the slave data sheet and set the master to match. A wrong mode often reads data shifted by one bit, which looks like values doubled or halved.' ] },
  { id: 'i2c-addressing', u: 'bus', q: 'How does an I2C transfer start, and what is the address byte for a device at 0x68?', tags: ['i2c', 'start', 'stop', 'ack', 'address'], a: [
    'A START is SDA going low while SCL is high. A STOP is SDA going high while SCL is high. Data may only change while SCL is low.',
    'After START, the master sends the 7 bit address followed by a read or write bit, and the slave pulls SDA low for one clock to acknowledge (ACK).',
    { m: `0x68 write → ${V.addrW}` },
    { m: `0x68 read → ${V.addrR}` },
    'Data sheets mix the two styles, so check whether yours quotes the 7 bit address or the shifted 8 bit byte. Many failed first I2C reads come from that one bit.' ] },
  { id: 'i2c-pullup', u: 'bus', q: 'How do you choose the I2C pull-up resistor value?', tags: ['i2c', 'pull-up', 'rise time', 'bus capacitance', 'um10204'], a: [
    'The NXP I2C specification gives a range. The lowest value is set by how much current an output can sink while staying low, and the highest by the rise time the bus capacitance allows.',
    { m: 'Rp(min) = (VDD − 0.4 V) / 3 mA' },
    { m: 'Rp(max) = tr / (0.8473 × Cb)' },
    `At 3.3 V with 200 pF in fast mode (tr = 300 ns), the range is ${n(V.i2cFast.min)} Ω to ${n(V.i2cFast.max)} Ω. In standard mode (1000 ns) the top limit rises to ${n(V.i2cStd.max)} Ω.`,
    `So the usual 4.7 kΩ gives a ${n(V.rise47 * 1e9, 3)} ns rise time on that bus: fine at 100 kHz, too slow at 400 kHz.` ] },
  { id: 'i2c-bus-stuck', u: 'bus', q: 'An I2C bus is stuck with SDA held low. How do you recover it?', tags: ['i2c', 'bus stuck', 'clock stretching', 'recovery'], a: [
    'This usually happens when the master resets in the middle of a read. The slave is still sending a 0 bit and holds SDA low, waiting for clocks.',
    'The fix from the I2C specification: switch SCL to a GPIO and send up to nine clock pulses until the slave releases SDA, then send a STOP.',
    'Do not confuse this with clock stretching, where a slave holds SCL low to make the master wait. The master must allow for that, so always use a timeout rather than waiting on SCL forever.',
    'Run the recovery routine at every boot before the I2C peripheral is enabled.' ] },
  { id: 'can-arbitration', u: 'bus', q: 'How does CAN decide which node transmits when two start together?', tags: ['can', 'arbitration', 'dominant', 'recessive', 'identifier'], a: [
    'CAN uses a twisted pair with a dominant level (logic 0) and a recessive level (logic 1). If any node sends dominant, the whole bus reads dominant.',
    'Every node sends its identifier MSB first and reads the bus back. A node that sends a recessive 1 but reads a dominant 0 has lost, and stops at once. The winner never notices, so no time is wasted.',
    { m: `0x123, 0x065, 0x064 → ${E.hex(V.canWin, 3)}` },
    `The lowest identifier has the highest priority. The bus needs a 120 Ω resistor at each end, so with power off you should measure ${n(V.canTerm)} Ω between CANH and CANL.` ] },
  { id: 'can-bit-timing', u: 'bus', q: 'Set up CAN bit timing for 500 kbit/s from an 8 MHz clock.', tags: ['can', 'bit timing', 'time quanta', 'sample point'], a: [
    'A CAN bit is split into time quanta (tq): one sync quantum, then TSEG1, the sample point, then TSEG2.',
    `With prescaler 1, one tq is ${n(V.can.tq * 1e9)} ns. A 2 µs bit then needs ${V.can.nTq} tq. Choose TSEG1 = 13 and TSEG2 = 2.`,
    { m: `bit rate = ${n(V.can.bitrate / 1e3)} kbit/s` },
    { m: `sample point = 14/16 = ${n(V.can.samplePct)} %` },
    'CiA, the CAN in Automation group, recommends a sample point near 87.5 %. Every node on the bus should use a similar sample point, not only the same bit rate.' ] },

  // ---------- RTOS ----------
  { id: 'rtos-vs-superloop', u: 'rtos', q: 'When would you use an RTOS instead of a super loop?', tags: ['rtos', 'super loop', 'bare metal', 'real time'], a: [
    'A super loop calls each job in turn forever. It is simple and fine while every job is short. But one slow job delays all the others.',
    'An RTOS (real time operating system) runs jobs as separate tasks with priorities. A high priority task runs as soon as it is ready, so its timing no longer depends on how slow the other code is.',
    'Pick an RTOS when you have several independent timing needs, such as a control loop, a network stack and a display, or when a blocking driver would stall a loop.',
    'Real time means predictable, not fast. A hard real time deadline must never be missed, such as an airbag; a soft one may be missed now and then, such as a display refresh.' ] },
  { id: 'task-states', u: 'rtos', q: 'What are the states of an RTOS task?', tags: ['task', 'scheduler', 'ready', 'blocked', 'preemptive'], a: [
    'In FreeRTOS terms: Running (it has the CPU), Ready (it could run but a higher or equal priority task has the CPU), Blocked (waiting for a delay, queue, semaphore or event) and Suspended (taken out until resumed).',
    'A preemptive scheduler always runs the highest priority Ready task. Tasks of equal priority share the CPU by time slicing on each tick.',
    'A blocked task uses no CPU time. That is the big win over a busy wait loop, and why every task should block on something instead of spinning.',
    'If the idle task never runs, some task is not blocking, and lower priority tasks will starve.' ] },
  { id: 'semaphore-vs-mutex', u: 'rtos', q: 'What is the difference between a semaphore and a mutex?', tags: ['semaphore', 'mutex', 'ownership', 'signalling'], a: [
    'A mutex protects a shared resource, such as a UART or an SPI bus. It has an owner: only the task that took it may give it back, and it usually has priority inheritance.',
    'A binary semaphore is for signalling. An ISR can give it and a task waits on it, so the ISR stays short and the task does the work. It has no owner.',
    'A counting semaphore counts events or free resources, for example how many buffers are available.',
    'So: use a mutex for mutual exclusion and a semaphore for synchronisation. Never take a mutex inside an ISR.' ] },
  { id: 'priority-inversion', u: 'rtos', q: 'What is priority inversion, and how does priority inheritance fix it?', tags: ['priority inversion', 'priority inheritance', 'mars pathfinder', 'mutex'], a: [
    'A low priority task L holds a mutex. A high priority task H wants it and blocks. Then a medium task M, which does not need the mutex, preempts L. Now H waits for M, a lower priority task.',
    'With priority inheritance, L is raised to H\'s priority while it holds the mutex. M cannot preempt it, L finishes quickly, gives the mutex back and drops to its own priority.',
    'The famous case is the Mars Pathfinder lander in 1997, which kept resetting until engineers enabled priority inheritance on a mutex.',
    'Inheritance shortens the problem but does not remove it. Keeping the code inside a mutex short still matters most.' ] },
  { id: 'deadlock', u: 'rtos', q: 'What is a deadlock, and how do you prevent it?', tags: ['deadlock', 'lock order', 'mutex', 'timeout'], a: [
    'Two tasks each hold one lock and wait for the other\'s. Neither can move, so both wait forever.',
    'A deadlock needs four conditions at once: mutual exclusion, hold and wait, no preemption of locks, and a circular wait. Break any one and it cannot happen.',
    c('/* every task takes the locks in the same order */', 'xSemaphoreTake(spi_mutex, portMAX_DELAY);', 'xSemaphoreTake(flash_mutex, pdMS_TO_TICKS(50));'),
    'The simplest rule is a fixed lock order across the whole project. Add a timeout on the take, so a task that cannot get a lock can report an error instead of hanging silently.' ] },
  { id: 'queue-from-isr', u: 'rtos', q: 'How do you send data from an ISR to a task?', tags: ['queue', 'fromisr', 'freertos', 'isr', 'yield'], a: [
    'Use a queue. The ISR copies the value in, and the task blocks on the queue and wakes when data arrives. In FreeRTOS, ISRs must use the FromISR versions of the API.',
    c('void ADC_IRQHandler(void) {', '  BaseType_t woken = pdFALSE;', '  uint16_t s = ADC1->DR;', '  xQueueSendFromISR(q, &s, &woken);', '  portYIELD_FROM_ISR(woken);', '}'),
    'The woken flag tells the kernel that a higher priority task is now ready. The yield switches to it as soon as the ISR exits instead of at the next tick.',
    'A queue copies the data, so the ISR can reuse its local variable at once.' ] },
  { id: 'rate-monotonic', u: 'rtos', q: 'Three tasks take 1, 2 and 3 ms and run every 4, 10 and 20 ms. Will they meet their deadlines?', tags: ['rate monotonic', 'schedulability', 'utilisation', 'liu layland'], a: [
    'With rate monotonic scheduling, the task with the shortest period gets the highest priority. First add up the CPU utilisation, U = Σ C/T.',
    { m: `U = 1/4 + 2/10 + 3/20 = ${n(V.u3)}` },
    { m: `bound 3(2^(1/3) − 1) = ${n(V.rm3)}` },
    `${n(V.u3)} is below the Liu and Layland bound, so every deadline is met. For many tasks the bound falls towards ${n(V.rmInf, 3)}.`,
    `The exact check, response time analysis, gives worst case responses of ${V.rt3.join(', ')} ms, all within the periods. If U is above the bound, run that exact check before you give up.` ] },
  { id: 'task-stack-size', u: 'rtos', q: 'How do you size a task stack and catch a stack overflow?', tags: ['stack', 'stack overflow', 'high water mark', 'freertos'], a: [
    'Start with a generous guess, run the task through its worst path, then measure how much was really used. FreeRTOS fills each stack with a known pattern, and uxTaskGetStackHighWaterMark reports how much was never touched.',
    'Leave a margin, often 25 to 50 %, for paths your test did not reach.',
    'Turn on configCHECK_FOR_STACK_OVERFLOW during development, so the kernel calls a hook when a task runs past its stack.',
    'Stack users to watch: large local arrays, printf with floats, and deep or recursive calls. A stack overflow corrupts the next block of RAM, so the crash shows up somewhere else, which makes it hard to find.' ] },

  // ---------- Hardware, power and debugging ----------
  { id: 'adc-battery-reading', u: 'hw', q: 'A 12 bit ADC with a 3.3 V reference reads 2600 through a 100 kΩ and 100 kΩ divider. What is the battery voltage?', tags: ['adc', 'lsb', 'resolution', 'battery', 'divider'], a: [
    'First find the size of one step (LSB). Then turn the code into the pin voltage and undo the divider, which halves the battery voltage.',
    { m: `LSB = 3.3 / 4096 = ${n(V.lsb12 * 1e3)} mV` },
    { m: `Vbat = 2600 × LSB × 2 = ${n(V.bat)} V` },
    'Some code divides by 4095 instead of 4096; the difference is less than one LSB, but say which one you use.',
    'A 100 kΩ divider is high impedance, so put a 100 nF capacitor from the ADC pin to ground. It feeds the sampling capacitor and stops the reading from sagging.' ] },
  { id: 'adc-oversampling', u: 'hw', q: 'How can you get more resolution from an ADC by oversampling?', tags: ['oversampling', 'decimation', 'resolution', 'adc'], a: [
    'Take many samples and add them up, then shift the sum right. Each extra bit of resolution needs 4 times as many samples.',
    { m: `+2 bits: 4^2 = ${V.os2} samples` },
    { m: `+4 bits: 4^4 = ${V.os4} samples` },
    c('uint32_t sum = 0;', 'for (int i = 0; i < 16; i++) sum += adc_read();', 'uint16_t v14 = sum >> 2;  /* 12 bit to 14 bit */'),
    'It only works if there is at least about one LSB of random noise on the input, so the samples differ. It also lowers the output rate by the same factor of 4 per bit.' ] },
  { id: 'pwm-as-dac', u: 'hw', q: 'How do you make an analog voltage from a microcontroller that has no DAC?', tags: ['pwm', 'dac', 'rc filter', 'analog output'], a: [
    'Generate PWM and pass it through an RC low pass filter. The filter keeps the average, which is the duty cycle times the supply voltage. With R = 10 kΩ and C = 1 µF:',
    { m: `fc = 1/(2πRC) = ${n(V.rcFc)} Hz` },
    'Put the cutoff far below the PWM frequency, so the ripple is small. A 20 kHz PWM is over a thousand times higher than this cutoff.',
    'The trade off is speed: a low cutoff means the output takes tens of milliseconds to settle after a duty change. For audio or fast waveforms, use a real DAC or a second order filter.' ] },
  { id: 'battery-life', u: 'hw', q: 'A sensor node draws 10 mA for 50 ms every second and 20 µA asleep. How long does a 2000 mAh battery last?', tags: ['low power', 'sleep mode', 'battery life', 'duty cycle'], a: [
    'Work out the average current over one second, then divide the capacity by it.',
    { m: `Iavg = 10 × 0.05 + 0.02 × 0.95` },
    { m: `Iavg = ${n(V.avgI, 3)} mA` },
    { m: `2000 / ${n(V.avgI, 3)} = ${n(V.days, 4)} days` },
    `Awake all the time, it would last only ${n(V.awake, 3)} days. Sleep modes stop the CPU clock and switch off unused peripherals, which is where the gain comes from.`,
    'In practice, battery self discharge and regulator quiescent current cut this figure, so measure the real sleep current with a good meter.' ] },
  { id: 'jtag-vs-swd', u: 'hw', q: 'What is the difference between JTAG and SWD?', tags: ['jtag', 'swd', 'debugger', 'programming'], a: [
    'Both let a debugger program flash, stop the core, set breakpoints and read memory.',
    'JTAG uses at least four signals: TCK, TMS, TDI and TDO, plus an optional TRST. It can chain several chips and is also used for boundary scan testing of a board.',
    'SWD (serial wire debug) is Arm\'s two pin version: SWDIO and SWCLK. It gives the same debug access on Cortex-M parts with fewer pins, and SWO can add a trace output.',
    'On a custom board, always bring out SWDIO, SWCLK, NRST, ground and a target voltage pin. Leaving out the reset pin is a common reason a debugger cannot connect.' ] },
  { id: 'brown-out-reset', u: 'hw', q: 'What is a brown-out reset, and why enable it?', tags: ['brown-out', 'bod', 'reset', 'supply', 'eeprom corruption'], a: [
    'A brown-out is a supply dip that is too low for reliable operation but not low enough for a full power on reset.',
    'In that zone the CPU may run with too little voltage for its clock speed. It can execute garbage, and a flash or EEPROM write in progress can be corrupted.',
    'A brown-out detector holds the chip in reset while the supply is below a set threshold, then releases it cleanly when the supply recovers.',
    'Enable it on any product that stores data or runs from a battery, and set the threshold above the minimum voltage for your clock frequency. Check the reset cause register to find out how often it trips in the field.' ] },
  { id: 'open-drain-push-pull', u: 'hw', q: 'What is the difference between a push-pull and an open drain output?', tags: ['gpio', 'open drain', 'push pull', 'wired and'], a: [
    'A push-pull output has a transistor to drive high and one to drive low, so it gives a strong, fast edge both ways.',
    'An open drain output can only pull low. A pull-up resistor makes the high level, which can even be a different voltage from the chip\'s own supply.',
    'Open drain lets several devices share one wire without a fight: any device can pull low, and the line is high only if nobody does. That wired AND is why I2C and many interrupt lines use it.',
    'Never connect two push-pull outputs together. If one drives high while the other drives low, a large current flows through both.' ] },
  { id: 'logic-analyser-scope', u: 'hw', q: 'When do you use a logic analyser instead of an oscilloscope?', tags: ['logic analyser', 'oscilloscope', 'debug', 'protocol decode'], a: [
    'A logic analyser shows many digital lines as 1s and 0s over a long time and decodes protocols such as UART, SPI and I2C into bytes. Use it to answer "what was sent, and in what order".',
    'An oscilloscope shows the real analog voltage. Use it to answer "is the signal healthy": rise times, ringing, noise, a pull-up that is too weak, or a supply dip.',
    'Sample at least 4 times faster than the fastest clock on the logic analyser, and 10 times is safer. A 1 MHz SPI clock needs 4 MS/s or more.',
    'A good habit: toggle a spare GPIO at the start and end of an ISR and watch it on a channel. It shows the real ISR time and how often it runs.' ] },
  { id: 'hardfault-debug', u: 'hw', q: 'Your Cortex-M firmware lands in the HardFault handler. How do you find the cause?', tags: ['hardfault', 'cfsr', 'debug', 'stack frame'], a: [
    'The core stacked the registers at the moment of the fault. Read the stacked PC from the exception stack frame, which points at or near the faulting instruction. Look it up in the map file or disassembly.',
    'Then, on a Cortex-M3, M4 or M7, read the fault status registers. The CFSR at 0xE000ED28 says what kind of fault it was, such as an invalid memory access, an unaligned access or a divide by zero. The HFSR at 0xE000ED2C shows whether another fault escalated into a HardFault.',
    'The usual causes are a stack overflow, a bad or uninitialised pointer, a peripheral used before its clock was enabled, and an unaligned access on a Cortex-M0.' ] },
];
