{
// ---------- helpers ----------
// Pure helpers and the coach's rules live in coach.js, where they are tested (tests/run.sh).
const { isNum, arr, pd, ymd, addD, avg, median, cap1, r1, hm, mss, plural, isQ, kindOf, isKey, isStrength, isExtra, sesId, doneMin, extraMin, planMin, lapSec, lapKm, lapPace, swimNet, paceOf, DRIFT, driftOf, secOf } = Coach;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SPORTS = ['swim', 'bike', 'run', 'rings', 'hike', 'climb', 'mobility']; // old 'strength' sessions are shown as rings (one "Strength" sport)
const STATUS = ['planned', 'done', 'skipped', 'moved'];
const FLAGS = ['green', 'yellow', 'red'];
const SPORT_WORD = Notes.SPORT;
const SPORT_ALL = { swim: 'swims', bike: 'rides', run: 'runs', strength: 'strength', rings: 'strength', hike: 'hikes', climb: 'climbing', mobility: 'mobility' };
const SPORT_NAME = SPORT_WORD; // the word alone: charts, legends and sentences. Where it is drawn, spIc() puts the sport's icon in front.
// Icons for the sports (24×24, in the sport's colour), so every phone shows the same marks.
// Swim, bike and run are the figures of the app icon, traced from it and filled (class sf). The others are drawn to match.
const LIFTER = '<path class="sf" d="M0.7 4.87L0.79 4.98L1.52 4.98L1.61 5.05L1.62 7.63L1.74 7.75L2.99 7.69L3.01 5.1L3.07 5L3.37 4.98L3.46 5.06L3.47 6.49L3.58 6.6L4.6 6.55L4.68 5L6.52 5.02L6.54 5.15L5.17 7.83L5.1 8.26L5.36 8.86L7.95 11.8L8.1 11.81L8.42 11.45L8.56 11.48L9.65 13.67L9.58 13.79L4.21 16.05L5.98 20.64L3.91 22.55L3.92 22.71L7.81 22.7L7.63 17.93L11.5 16.75L11.54 14.77L11.66 14.67L12.36 14.67L12.45 14.74L12.51 16.75L16.36 17.92L16.19 22.7L20.09 22.7L20.09 22.55L18.02 20.64L19.79 16.05L14.42 13.79L14.35 13.68L15.44 11.48L15.58 11.45L15.9 11.81L16.05 11.8L18.64 8.86L18.9 8.26L18.83 7.83L17.46 5.15L17.49 5.01L19.32 5L19.4 6.55L20.42 6.6L20.53 6.49L20.54 5.06L20.63 4.98L20.93 5L20.99 5.1L21.01 7.69L21.11 7.75L22.36 7.7L22.38 5.06L22.48 4.98L23.27 4.95L23.3 4.18L23.21 4.06L22.48 4.06L22.38 3.98L22.34 1.33L21.11 1.29L21.01 1.35L20.99 3.94L20.89 4.06L20.63 4.06L20.54 3.98L20.53 2.55L20.43 2.45L19.4 2.5L19.38 3.96L19.28 4.06L16.96 4.06L16.76 3.92L16.36 4.06L7.64 4.06L7.24 3.92L7.04 4.06L4.74 4.06L4.62 3.96L4.6 2.5L3.58 2.45L3.47 2.55L3.46 3.98L3.12 4.06L3.01 3.94L2.99 1.35L1.72 1.3L1.62 1.41L1.62 3.98L1.52 4.06L0.73 4.09zM9.83 9.82L9.86 9.53L7.1 7.79L7.86 5L16.16 5.03L16.9 7.79L14.13 9.54L14.12 9.9L13.14 10.06L10.86 10.06L9.91 9.92zM10.25 7.27L10.34 7.84L10.59 8.33L10.98 8.71L11.44 8.95L11.99 9.04L12.55 8.95L13.04 8.69L13.42 8.31L13.66 7.85L13.75 7.29L13.66 6.74L13.41 6.25L13.03 5.88L12.56 5.63L12.01 5.54L11.45 5.63L10.96 5.88L10.57 6.27L10.34 6.74z"/>';
const SP_PATH = {
  swim: '<path class="sf" d="M13.31 19.07C13.25 19.03 13.27 19.03 13.66 18.84C14.37 18.52 15.25 17.99 15.81 17.54C16.25 17.18 16.99 16.64 17.32 16.44C17.5 16.33 17.74 16.17 17.87 16.09C18.51 15.66 19.45 15.46 20.42 15.53C21.1 15.59 21.67 15.79 21.25 15.82C20.29 15.91 19.93 15.96 19.69 16.06C18.98 16.36 18.19 16.85 17.36 17.49C16.42 18.23 15.47 18.75 14.67 18.97C14.34 19.06 13.4 19.13 13.31 19.07zM9.84 18.31C9.65 18.3 9.41 18.26 9.31 18.23C9.22 18.21 9.1 18.18 9.05 18.18C9 18.18 8.92 18.17 8.88 18.14C8.84 18.12 8.76 18.09 8.7 18.08C8.17 17.95 7.2 17.44 6.81 17.1C6.62 16.92 6.66 16.9 6.98 17.01C8.01 17.36 8.22 17.4 8.98 17.43C9.53 17.45 9.95 17.4 10.56 17.27C11.6 17.04 12.78 16.4 14.86 14.93C16.73 13.6 17.52 13.27 18.94 13.23C20.13 13.2 21.05 13.5 22.13 14.27C22.8 14.75 22.83 14.85 22.24 14.61C20.27 13.82 17.89 14.26 16.16 15.74C16.06 15.83 15.94 15.92 15.9 15.94C15.85 15.96 15.65 16.1 15.45 16.24C14.5 16.91 13.36 17.58 12.78 17.79C12.34 17.95 12.15 18.01 12.02 18.05C11.93 18.07 11.81 18.11 11.75 18.14C11.69 18.16 11.59 18.18 11.52 18.18C11.45 18.18 11.37 18.2 11.33 18.22C11.26 18.26 10.46 18.36 10.28 18.35C10.24 18.35 10.04 18.33 9.84 18.31zM9.4 16.04C9.32 16.03 9.11 15.99 8.94 15.96C8.43 15.88 8.12 15.76 7 15.2C6.05 14.73 5.58 14.51 4.98 14.28C4.84 14.22 4.77 14.2 4.37 14.09C3.39 13.81 2.2 13.89 0.94 14.3C0.48 14.45 0.55 14.33 1.14 13.91C2.79 12.77 4.68 12.57 6.52 13.35C6.64 13.4 7.12 13.65 7.6 13.89C9.83 15.05 11.01 15.35 12.34 15.11C12.85 15.02 12.91 15.05 12.6 15.26C12.16 15.56 11.45 15.86 11.01 15.94C10.88 15.96 10.74 16 10.69 16.02C10.58 16.06 9.6 16.08 9.4 16.04zM10.73 14.14C10.12 14.08 9.61 13.97 8.83 13.75C8.58 13.67 7.37 13.19 7.21 13.1C7.08 13.02 7.2 13 7.76 12.98C9.75 12.91 11.08 12.13 12.29 10.32C12.51 9.99 12.52 9.99 12.82 10.18C13.35 10.54 13.92 11.33 13.92 11.71C13.92 11.78 14.02 11.85 14.06 11.8C14.12 11.75 14.16 11.23 14.12 11.03C13.99 10.38 13.62 9.92 12.58 9.08C12.26 8.83 11.79 8.44 11.53 8.21C10.4 7.23 10.44 7.25 10.19 7.31C10.08 7.33 9.91 7.36 9.81 7.38C9.32 7.44 8.82 7.52 8.6 7.56C8.23 7.64 7.88 7.68 7.73 7.69C7.65 7.69 7.49 7.71 7.38 7.73C7.27 7.76 7.08 7.78 6.95 7.79C6.83 7.79 6.63 7.81 6.5 7.84C6.36 7.87 6.21 7.89 6.14 7.89C6.08 7.89 5.93 7.9 5.82 7.92C5.31 8.01 5.05 8.06 4.85 8.11C4.73 8.14 4.57 8.18 4.51 8.19C4.44 8.21 4.34 8.24 4.29 8.26C4.23 8.28 4.09 8.32 3.96 8.36C3.84 8.4 3.48 8.53 3.17 8.65C2.26 9.01 2.23 9.02 2.2 8.99C2.16 8.94 2.86 8.38 3.56 7.9C4.78 7.08 5.85 6.5 7.09 6C8.16 5.58 9.12 5.23 9.42 5.17C9.49 5.16 9.6 5.13 9.66 5.11C9.76 5.07 9.86 5.05 10.2 4.97C10.79 4.83 10.88 4.86 13.72 6.25C14.59 6.68 16.27 7.56 16.45 7.68C17.13 8.16 17.73 9.37 17.8 10.42C17.84 10.93 18.45 10.15 18.48 9.55C18.64 7.08 21.15 5.78 22.72 7.35C24.76 9.39 21.73 12.91 19.04 11.64C18.71 11.48 18.68 11.5 18.76 11.82C18.83 12.11 18.82 12.15 18.67 12.21C18.49 12.29 18.29 12.53 18.32 12.65C18.35 12.76 18.26 12.8 17.67 13C17.49 13.07 17.26 13.15 17.16 13.19C16.95 13.27 16.92 13.25 16.9 13.01C16.89 12.8 16.83 12.75 16.68 12.8C16.63 12.83 16.31 12.97 15.98 13.11C14.72 13.67 13.89 13.92 12.71 14.11C12.43 14.16 11.07 14.18 10.73 14.14z"/>',
  bike: '<path class="sf" d="M18.49 21.73C15.73 21.4 13.95 18.95 14.5 16.25C14.69 15.3 15.09 14.59 15.88 13.83C16.36 13.36 16.35 13.36 16.57 13.86C16.75 14.26 16.76 14.22 16.44 14.52C13.66 17.1 16.24 21.75 19.89 20.73C22.56 19.98 23.44 16.57 21.47 14.59C20.68 13.8 19.54 13.4 18.43 13.54L18.07 13.59L18 13.52C17.93 13.45 17.71 12.95 17.71 12.86C17.71 12.65 19.16 12.57 19.85 12.75C19.9 12.76 20.01 12.79 20.09 12.81C21.58 13.16 22.86 14.47 23.27 16.06C23.38 16.48 23.38 16.54 23.39 17.19C23.39 17.92 23.36 18.09 23.16 18.71C22.75 19.97 21.43 21.24 20.21 21.54C20.16 21.55 20.04 21.58 19.96 21.61C19.51 21.73 18.89 21.78 18.49 21.73zM4.51 21.71C3.18 21.49 2.08 20.79 1.34 19.67C1.08 19.28 1.05 19.22 0.82 18.6C0.65 18.12 0.59 17.66 0.61 16.98C0.62 16.46 0.64 16.33 0.76 15.91C1.49 13.3 4.41 11.92 6.92 13C7.38 13.2 7.38 13.2 7.12 13.59C6.89 13.93 6.89 13.93 6.64 13.82C4.22 12.75 1.46 14.53 1.46 17.17C1.46 18.29 2.01 19.42 2.87 20.08C4.74 21.52 7.31 20.91 8.41 18.78C8.56 18.49 8.6 18.46 8.76 18.52C8.81 18.53 8.94 18.56 9.06 18.57C9.43 18.63 9.44 18.67 9.18 19.19C8.66 20.23 7.87 20.98 6.82 21.41C6.55 21.52 6.52 21.53 6.22 21.61C5.76 21.73 4.95 21.77 4.51 21.71zM10.77 19.4C10.3 19.29 9.84 18.9 9.77 18.58C9.71 18.31 9.64 18.25 9.32 18.21C9.22 18.2 9.09 18.18 9.05 18.16C9.01 18.14 8.94 18.13 8.89 18.13C8.85 18.13 8.76 18.12 8.69 18.1C8.56 18.07 8.22 18.01 7.91 17.96C7.8 17.95 7.61 17.91 7.48 17.89C7.35 17.87 7.18 17.84 7.1 17.83C7.03 17.81 6.89 17.79 6.8 17.77C6.63 17.74 6.5 17.71 6.19 17.66C6.04 17.64 5.7 17.58 5.19 17.49C4.73 17.41 4.7 17.19 5.09 16.73C5.22 16.58 5.54 16.19 5.8 15.87C6.06 15.55 6.34 15.2 6.43 15.09C6.94 14.47 7.13 14.24 8.16 12.91C8.9 11.95 8.83 12.09 8.73 11.7C8.54 11 8.3 10.24 8.26 10.19C8.23 10.15 8.15 10.14 7.79 10.14C7.26 10.12 7.23 10.11 6.92 9.78C6.69 9.54 6.67 9.5 6.76 9.44C6.85 9.38 8.3 9.45 8.43 9.52C8.63 9.62 9.23 9.99 9.23 10.01C9.23 10.05 9.12 10.09 9.02 10.09C8.84 10.09 8.84 10.12 9.1 10.92C9.35 11.66 9.39 11.74 9.49 11.71C9.52 11.7 9.71 11.68 9.92 11.65C10.13 11.63 10.39 11.6 10.5 11.59C10.96 11.52 10.97 11.54 10.8 11.91C10.65 12.24 10.66 12.24 10.13 12.28C9.51 12.32 9.5 12.08 10.17 14.27C10.24 14.51 10.36 14.92 10.44 15.18C10.73 16.14 10.95 16.74 11.01 16.75C11.04 16.76 11.15 16.78 11.25 16.79C11.35 16.81 11.46 16.83 11.49 16.84C11.58 16.87 11.6 16.85 12.5 15.76C12.63 15.6 12.97 15.19 13.27 14.84C13.56 14.49 13.91 14.07 14.06 13.89C14.2 13.72 14.61 13.24 14.97 12.82C16.17 11.41 16.13 11.51 15.37 11.6C14.37 11.71 14.22 11.72 13.93 11.75C13.76 11.77 13.6 11.79 13.56 11.79C13.5 11.81 13.39 11.96 12.14 13.76C11.53 14.64 11 15.38 10.97 15.38C10.88 15.38 10.59 14.5 10.64 14.36C10.66 14.3 10.74 14.02 10.82 13.72C11.04 12.98 11.04 12.96 11.13 12.68C11.27 12.19 11.56 11.13 11.56 11.07C11.56 11.02 11.51 10.98 11.35 10.88C10.56 10.44 9.14 9.59 7.48 8.55C7.04 8.28 7.05 8.3 7.33 7.65C7.91 6.33 8.98 5.27 10.47 4.53C10.63 4.46 10.75 4.38 10.74 4.36C10.72 4.29 9.69 4.21 8.18 4.16C7.84 4.15 7.55 4.13 7.53 4.12C7.45 4.07 7.58 4.05 8.11 4.03C9.25 3.99 10.19 3.96 11.33 3.93C11.98 3.91 12.61 3.89 12.74 3.87C13.07 3.82 14.62 3.88 14.72 3.94C14.73 3.95 14.82 3.97 14.93 3.98C15.2 4.02 15.23 4.06 15.41 4.68C15.46 4.84 15.53 5.07 15.56 5.19C15.7 5.64 15.74 5.8 15.79 5.97C15.81 6.06 15.85 6.2 15.87 6.27C15.89 6.35 15.93 6.49 15.95 6.58C15.98 6.67 16.01 6.78 16.03 6.83C16.04 6.87 16.09 7.07 16.15 7.27C16.33 7.95 16.35 8 16.45 8.03C16.5 8.05 16.58 8.08 16.63 8.11C16.68 8.13 16.74 8.14 16.76 8.14C16.78 8.14 16.88 8.17 16.97 8.2C17.07 8.23 17.26 8.29 17.39 8.33C17.53 8.37 17.73 8.43 17.84 8.46C17.95 8.5 18.15 8.56 18.28 8.6C19.26 8.89 19.22 8.86 19.35 9.16C19.53 9.55 19.45 9.66 19.13 9.44C18.93 9.3 18.74 9.24 18.46 9.21C18.33 9.2 18.18 9.18 18.13 9.17C18.07 9.15 17.95 9.14 17.85 9.14C17.75 9.14 17.49 9.13 17.27 9.11C17.05 9.1 16.57 9.07 16.2 9.05C15.43 9 15.46 9.01 15.29 8.69C14.16 6.59 13.86 6.09 13.79 6.2C13.78 6.22 13.78 6.24 13.79 6.26C13.8 6.27 13.82 6.34 13.83 6.4C13.84 6.47 13.89 6.67 13.94 6.85C14.05 7.29 14.07 7.27 13.51 7.3C12.38 7.34 11.86 7.41 11.43 7.56L11.21 7.64L10.94 7.55C10.8 7.5 10.64 7.44 10.58 7.41C10.52 7.39 10.45 7.37 10.43 7.37C10.32 7.37 10.39 7.42 12.07 8.67C12.58 9.05 12.81 9.22 13.23 9.56C13.4 9.69 13.7 9.93 13.91 10.08C14.4 10.46 14.38 10.39 14.13 10.87C14.03 11.05 14.06 11.13 14.21 11.1C14.39 11.07 15 11 15.34 10.97C15.91 10.93 15.91 10.93 15.58 10.09C15.4 9.64 15.38 9.66 16.06 9.64C16.35 9.63 16.97 9.61 17.44 9.59C17.9 9.57 18.36 9.56 18.46 9.57C19.42 9.66 19.72 10.84 18.91 11.4C18.65 11.58 18.09 11.73 17.97 11.65C17.79 11.52 17.87 11.22 18.09 11.18C18.55 11.11 18.82 10.87 18.82 10.55C18.82 10.2 18.52 10.06 17.91 10.14C17.72 10.17 17.49 10.19 16.83 10.24C16.24 10.28 16.25 10.27 16.43 10.72C16.51 10.9 16.61 11.15 16.66 11.28C16.79 11.61 16.98 12.08 17.11 12.37C17.17 12.5 17.21 12.61 17.21 12.62C17.21 12.63 17.29 12.82 17.39 13.05C17.64 13.63 17.87 14.16 18.1 14.7C18.69 16.09 18.97 16.69 19.11 16.85C19.35 17.11 19.34 17.37 19.09 17.52C18.81 17.69 18.55 17.53 18.43 17.1C18.38 16.93 17.99 16.01 17.68 15.32C17.56 15.07 17.36 14.61 17.22 14.3C16.37 12.37 16.35 12.33 16.26 12.38C16.22 12.4 15.9 12.76 15.66 13.05C15.59 13.14 15.41 13.34 15.26 13.51C15.11 13.68 14.88 13.96 14.75 14.14C14.62 14.31 14.45 14.52 14.37 14.61C14.24 14.75 13.54 15.58 13.26 15.92C13.19 16.02 12.93 16.32 12.69 16.59C12.46 16.87 12.23 17.13 12.2 17.18L12.13 17.27L12.22 17.43C12.75 18.45 11.85 19.67 10.77 19.4zM11.3 18.82C11.74 18.62 11.92 18.13 11.69 17.72C11.32 17.02 10.31 17.24 10.26 18.04C10.22 18.62 10.79 19.05 11.3 18.82zM9.82 17.5C9.89 17.4 10.02 17.24 10.12 17.14C10.22 17.03 10.31 16.93 10.31 16.92C10.31 16.88 10.08 16.13 9.89 15.54C9.82 15.31 9.71 14.97 9.66 14.79C9.6 14.6 9.51 14.3 9.45 14.11C9.15 13.16 9.09 12.95 9.09 12.91C9.09 12.67 8.97 12.75 8.57 13.26C8.16 13.79 8.17 13.74 8.47 14.09C9.19 14.92 9.6 15.88 9.66 16.9C9.69 17.34 9.71 17.33 9.1 17.25C8.77 17.21 8.77 17.2 8.74 16.8C8.72 16.4 8.58 15.93 8.39 15.54C8.18 15.13 7.73 14.55 7.62 14.55C7.57 14.55 7.1 15.09 6.67 15.62C6.64 15.67 6.38 15.99 6.1 16.33C5.48 17.07 5.49 17.06 6.08 17.13C6.18 17.14 6.39 17.18 6.54 17.2C6.68 17.22 6.89 17.26 6.99 17.27C7.35 17.32 7.6 17.36 8.08 17.44C8.5 17.51 8.62 17.53 8.77 17.55C9.02 17.58 9.34 17.63 9.45 17.66C9.65 17.71 9.7 17.69 9.82 17.5zM17.03 6.21C16.99 6.18 16.86 6.06 16.76 5.94C16.43 5.57 16.43 5.56 16.31 5.56C16.18 5.56 16.12 5.51 16.08 5.36C16.07 5.3 16.04 5.18 16.01 5.09C15.97 4.95 15.91 4.74 15.77 4.22C15.68 3.86 15.67 3.86 16.66 4.23C16.87 4.31 17.13 4.41 17.24 4.45C18.31 4.85 18.29 4.84 18.16 5.25C18.05 5.55 18.06 5.54 17.74 5.82C17.22 6.27 17.18 6.3 17.03 6.21zM18.01 4.35C17.75 4.24 17.15 4.01 16.67 3.82C15.58 3.39 15.69 3.46 15.17 2.94C14.66 2.45 14.66 2.44 14.9 2.37C15.35 2.25 16.5 2.2 16.9 2.29C18.14 2.57 18.74 3.12 18.74 3.96C18.74 4.61 18.7 4.63 18.01 4.35z"/>',
  run: '<path class="sf" d="M0.82 23.36C0.82 23.34 0.9 23.21 1 23.07C1.1 22.92 1.22 22.74 1.28 22.65C1.9 21.65 4.54 17.75 4.63 17.69C4.69 17.65 5 17.47 5.33 17.29C5.66 17.1 6.06 16.88 6.23 16.78L6.53 16.61L6.87 16.01C7.06 15.67 7.31 15.23 7.42 15.02C7.53 14.82 7.77 14.39 7.94 14.07C8.12 13.75 8.31 13.41 8.36 13.31C8.53 13 8.53 13.01 8.74 13.63C8.95 14.22 9 14.34 9.09 14.39C9.22 14.45 10.12 14.7 11.02 14.91C11.25 14.97 11.49 15.02 11.54 15.03C11.69 15.07 11.66 15.15 11.42 15.37C11.29 15.48 11.03 15.72 10.83 15.91C10.63 16.09 10.2 16.48 9.87 16.77C9.55 17.07 9.14 17.44 8.96 17.61C8.45 18.1 8.17 18.3 6.23 19.65C5.51 20.15 4.85 20.61 4.41 20.92C4.21 21.06 3.98 21.22 3.9 21.27C3.75 21.36 3.38 21.62 2.77 22.06C2.58 22.2 2.3 22.4 2.15 22.5C1.58 22.9 1.36 23.06 1.13 23.23C0.89 23.4 0.82 23.43 0.82 23.36zM11.84 22.02C11.84 22.01 11.93 21.78 12.47 20.49C12.6 20.16 12.71 19.89 12.71 19.89C12.71 19.88 12.84 19.56 13 19.18C13.16 18.79 13.32 18.41 13.35 18.33C13.38 18.25 13.43 18.12 13.46 18.05C13.49 17.98 13.64 17.6 13.79 17.22C13.95 16.84 14.1 16.46 14.13 16.39C14.2 16.21 14.1 16.27 15 15.82C15.86 15.39 15.96 15.32 15.69 15.27C15.63 15.26 15.53 15.23 15.46 15.22C15.39 15.2 15.22 15.17 15.08 15.14C14.82 15.09 14.77 15.08 13.85 14.88C13.3 14.76 12.96 14.68 12.64 14.6C12.57 14.59 12.42 14.56 12.3 14.53C12.18 14.5 11.96 14.45 11.8 14.42C11.64 14.38 11.38 14.32 11.23 14.29C11.08 14.25 10.72 14.17 10.44 14.1C10.15 14.03 9.84 13.96 9.74 13.94C9.45 13.88 9.46 13.9 9.31 13.29C9.28 13.2 9.23 13.03 9.2 12.93C9.16 12.77 9.06 12.32 9.02 12.09C9.01 12.05 8.98 11.95 8.96 11.87C8.82 11.37 8.82 11.37 9.18 10.98C9.44 10.69 9.87 10.18 10.09 9.9C10.93 8.82 11.02 8.7 11.12 8.41C11.29 7.9 11.53 7.15 11.62 6.86C11.8 6.28 11.82 6.26 11.93 6.26C12.26 6.27 12.44 6.43 12.74 6.97C13 7.42 13.01 7.39 12.9 6.49C12.82 5.83 12.85 5.88 12.47 5.78C12.16 5.71 11.92 5.64 11.78 5.6C11.73 5.58 11.64 5.56 11.58 5.54C11.52 5.53 11.36 5.49 11.2 5.45C11.05 5.4 10.82 5.34 10.68 5.3C10.55 5.27 10.36 5.21 10.26 5.18C9.95 5.09 9.88 5.1 9.4 5.38C9.16 5.51 8.73 5.75 8.46 5.9C7.57 6.39 6.49 6.98 6.08 7.2C5.87 7.31 5.66 7.43 5.62 7.46C5.44 7.57 4.93 7.83 4.91 7.81C4.89 7.77 5.01 7.63 5.46 7.15C5.65 6.94 5.94 6.62 6.1 6.44C6.27 6.26 6.53 5.97 6.69 5.79C6.85 5.62 7.14 5.3 7.34 5.08C7.53 4.87 7.9 4.46 8.15 4.19C8.41 3.91 8.7 3.58 8.81 3.46C8.91 3.35 9.05 3.2 9.1 3.14L9.2 3.03L9.66 3.03C9.91 3.03 10.31 3.05 10.54 3.07C10.77 3.1 11.09 3.12 11.25 3.12C11.41 3.12 11.64 3.13 11.77 3.15C12.04 3.18 12.65 3.21 14 3.26C15.15 3.3 15.07 3.28 15.29 3.64C15.52 4.03 15.5 4.03 15.84 3.67C16 3.5 16.16 3.31 16.21 3.23L16.3 3.11L16.3 2.47C16.3 1.31 16.55 0.88 17.34 0.65C18.24 0.38 19.99 1.36 19.86 2.06C19.75 2.59 19.66 2.88 19.26 4C18.89 5 18.88 5.04 18.79 5.05C18.67 5.07 18.07 4.7 17.62 4.34C17.31 4.09 17.31 4.09 17.33 4.6C17.35 4.98 17.34 5.02 17.28 5.13C17.25 5.2 17.22 5.28 17.22 5.3C17.22 5.35 17.22 5.35 17.48 5.3C17.61 5.27 18.18 5.94 19.45 7.64C19.79 8.1 19.7 8.1 20.32 7.63C21.11 7.02 21.94 6.42 22.89 5.76C23.21 5.53 23.27 5.57 23.07 5.88C23.01 5.98 22.84 6.25 22.69 6.5C22.54 6.74 22.34 7.06 22.24 7.21C22.07 7.49 21.98 7.63 21.39 8.54C21.2 8.83 20.97 9.2 20.86 9.37C20.49 9.95 20.07 10.56 20.01 10.6C19.94 10.65 20.06 10.72 19.01 9.94C18.59 9.62 18.09 9.25 17.89 9.1C17.25 8.62 17.28 8.68 17.5 8.31C17.73 7.92 17.79 7.73 17.87 7.13C17.91 6.87 17.82 6.91 17.63 7.25C17.37 7.71 13.87 11.12 13.67 11.11C13.57 11.11 13.21 11.01 12.7 10.85C12.14 10.68 12.36 10.86 13.62 11.59C13.87 11.74 14.16 11.91 14.26 11.97C14.35 12.03 14.67 12.22 14.97 12.38C15.26 12.55 15.61 12.76 15.75 12.84C16.18 13.11 16.65 13.39 16.85 13.5C16.95 13.56 17.32 13.78 17.67 13.99C18.02 14.2 18.44 14.44 18.59 14.53C18.84 14.67 18.87 14.7 18.87 14.76C18.86 14.83 18.15 15.6 16.96 16.82C15.98 17.83 13.52 20.39 13.19 20.73C12.39 21.59 11.84 22.11 11.84 22.02z"/>',
  strength: LIFTER, rings: LIFTER,
  hike: '<path class="sf" d="M8.81 12.77L8.9 12.98L9.08 14.82L13.85 15.83L13.42 22.53L17.74 22.57L17.79 22.38L15.58 20.13L17.24 14.34L14.54 12.12L17.69 9.96L17.84 9.97L20.4 23.21L20.51 23.3L21.09 23.26L18.1 6.74L17.39 6.8L17.29 6.89L17.65 9.09L14.75 9.97L14.65 9.9L13.76 7.65L13.83 6.11L10.28 5.87L9.75 8.99L9.24 11.04L8.79 11.26L8.87 12.51zM11.67 3.57L11.74 3.93L11.98 4.19L13.18 4.49L14.31 5.55L15.33 3.9L15.75 2.79L15.78 2.43L15.28 1.42L14.99 1.14L13.97 0.7L12.94 0.92L12.61 1.12L11.86 2.02zM2.91 22.72L2.91 22.87L3.07 22.89L10.96 17.47L11.3 15.81L8.59 15.2L8.34 12.67L8.16 12.75L7.32 16.77zM5.14 11.11L8.3 12.44L8.37 12.34L8.34 11.96L8.19 11.75L8.78 8.99L9.49 4.73L9.38 4.62L6.88 4.4L4.67 7.3z"/>',
  climb: '<path class="sf" d="M18.38 14.25L20.66 18.46L19.11 23.24L19.21 23.3L22.68 23.29L22.74 23.18L22.74 0.82L22.66 0.7L20.07 0.7L19.96 0.78L19.06 4.63L20.43 9.24zM6.84 15.58L6.94 15.7L12.33 16.4L12.65 20.29L17.51 20.05L17.47 19.87L14.48 18.46L15.57 14.82L15.49 14.73L14.15 14.18L14.09 14.08L14.16 13.97L14.61 13.85L17.69 11.8L17.73 11.68L17.61 11.42L17.48 11.36L14.49 12.22L12.94 10.47L15.94 7.82L18.52 2.06L18.49 1.93L18.23 1.78L18.11 1.81L14.51 6.68L10.9 8.54L9.01 7.89L8.89 7.92L7.75 11.07L7.47 12.2L7.06 12.33zM13.63 13.72L13.67 13.87L13.53 13.92L11.28 13L11.24 12.87L11.62 12.07L11.78 12.06zM12.02 7.66L12.19 7.62L12.76 6L12.97 4.57L12.84 4.26L12.12 3.42L10.85 3.12L9.78 3.63L9.18 4.61L9.1 4.98L9.28 6.46L9.38 6.64L9.67 6.83L10.86 6.89zM1.26 22.6L1.26 22.74L1.4 22.78L7.96 19.39L9.12 16.59L9.11 16.47L6.42 16.1L6.35 16L6.38 15.39L6.2 15.32L5.44 18z"/>',
  mobility: '<path class="sf" d="M19.51 6.57L19.57 6.9L19.8 7.14L20.9 7.42L21.84 8.36L21.95 8.39L22.01 8.34L22.89 6.87L23.27 5.85L23.3 5.51L22.84 4.59L22.72 4.43L22.57 4.32L21.84 3.98L21.63 3.92L21.42 3.94L20.69 4.12L20.52 4.19L20.38 4.31L19.69 5.14zM0.77 6.27L0.7 6.47L0.79 6.65L1.02 6.86L1.35 7.04L1.81 7.2L2.9 7.43L3.4 7.47L4.33 7.41L4.83 7.43L5.37 7.53L7.33 8.16L8.68 8.42L9.35 8.47L9.98 8.47L10.57 8.42L11.11 8.31L11.62 8.14L12.14 8.13L12.63 8.27L13.11 8.55L13.63 9L14.23 9.36L15.04 9.66L15.07 9.78L14.6 11.49L12.86 16.02L12.78 16.05L9.35 16.05L9.25 16.11L9.26 17.23L9.34 17.28L10.01 17.29L10.1 17.39L9.5 20L9.6 20.08L10.71 20.08L10.81 20.03L11.35 17.38L11.41 17.29L15.97 17.28L16.04 17.31L16.08 17.38L16.62 20.03L16.71 20.08L17.82 20.08L17.91 20.04L17.93 19.94L17.32 17.39L17.41 17.29L18.09 17.28L18.17 17.23L18.16 16.09L18.08 16.05L14.55 16.05L14.47 16.02L14.43 15.93L16.36 12.21L17.5 9.77L18.04 9.53L18.54 9.1L18.95 8.46L19.2 7.86L19.31 7.29L19.28 6.73L19.11 6.15L18.74 5.68L18.19 5.31L17.43 5.02L16.49 4.83L15.61 4.76L14.82 4.83L14.13 5.03L13.52 5.37L12.96 5.53L12.42 5.52L11.92 5.32L11.48 4.97L11.04 4.7L10.62 4.53L10.2 4.46L9.83 4.49L9.42 4.61L9.04 4.8L8.66 5.07L8.25 5.45L7.81 5.7L7.31 5.87L6.75 5.94L5.54 5.91L4.95 5.94L3.81 6.08L2.66 6.17L1.43 6.14L0.99 6.18z"/>'
};
// A sport's icon in its colour. say: the icon stands alone, so screen readers hear the sport's name.
const spIc = (sp, say) => SP_PATH[sp] ? `<svg class="si" viewBox="0 0 24 24" style="--sc:${sc(sp === 'strength' ? 'rings' : sp)}"${say ? ` role="img" aria-label="${esc(SPORT_WORD[sp])}"` : ' aria-hidden="true"'}>${SP_PATH[sp]}</svg>` : '';
// A sport's icon, or a plain dot in its colour when it has none.
const TSPORTS = SPORTS.filter(s => s !== 'rings' && !Coach.EXTRA.includes(s)); // the sports that count in hours
const timeMin = s => doneMin(s) + extraMin(s); // time done of one sport, extras too. For sums over sports use doneMin
const sc = s => SPORTS.includes(s) ? `var(--${s})` : 'var(--mute)';
const today = () => ymd(new Date());
const fd = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => Coach.dayText(s, o) || '—';
const ND = '<span class="nd">No data</span>';
// All durations show as H:MM (4:45), never as decimal hours.
// Exact duration in seconds: actual.sec if synced, else the sum of all laps (rests included) when it matches actual.min.
const durSec = a => { if (!a) return null; if (isNum(a.sec) && a.sec > 0) return a.sec; const L = arr(a.laps).filter(l => isNum(l?.sec)); if (!L.length || !isNum(a.min)) return null; const t = L.reduce((x, l) => x + l.sec, 0); return Math.abs(t - a.min * 60) <= Math.max(90, a.min * 6) ? t : null; };
const hms = sec => { const t = Math.round(sec); return `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const hh = h => isNum(h) ? hm(h * 60) : null;
const hrs = m => hm(m);
// slot_minutes keys are slot names (long_run, swim1, midweek_ride, strength_each…): map them to a sport.
const slotSport = k => /swim/i.test(k) ? 'swim' : /ride|bike/i.test(k) ? 'bike' : /run/i.test(k) ? 'run' : /strength|ring/i.test(k) ? 'rings' : /mobil/i.test(k) ? 'mobility' : /hik/i.test(k) ? 'hike' : /climb/i.test(k) ? 'climb' : null;

// ---------- models (tune here) ----------
// Form: fitness and fatigue are exponentially weighted averages of daily training load.
const FORM = {
  fitDays: 42,          // Fitness = 42-day weighted average of daily load
  fatDays: 7,           // Fatigue = 7-day weighted average of daily load
  over: -30, build: -10, fresh: 5, // Form < -30 overreaching · -30…-10 building · -10…+5 steady · > +5 fresh
  rampWarn: 7,          // Fitness rising more than this per week = ramping too fast
  minDays: 14,          // fewer days of training than this: no verdict yet
  raceLineDays: 112,    // show the race-day line on the main screens only in the last 16 weeks
  loadPerMin: { run: 1.2, bike: 0.9, swim: 0.6, strength: 0.6, rings: 0.6, hike: 0.7, climb: 0.6, mobility: 0.2 }, // when my own history has too few sessions with load
};
// Race-time prediction. Optimistic and conservative ends of each factor; the headline is the middle, rounded.
const RACE_MODEL = {
  weeksBack: 6,                         // use sessions from the last 6 weeks
  swim: { slower: [0.05, 0.08],         // open water + 3.8 km: 5–8% slower than recent steady pool pace
          cssToSteady: 1.05,            // no steady swims yet: CSS pace + 5% stands in for steady pace
          minSwims: 2, minMin: 15 },
  bike: { ftpFrac: [0.75, 0.68],        // Ironman power = 68–75% of latest FTP
          minRides: 3, minMin: 30,      // this many rides on the road with power show how fast I go for my watts (speed ∝ power^⅓)
          cda: [0.30, 0.36], crr: 0.005, kg: 85, air: 1.2, chain: 0.975 }, // until then: a flat road without wind. Drag area on aero bars and on the hoods, rolling resistance, rider with bike, air, what the chain passes on
  run: { fade: [0.10, 0.15],            // marathon after 180 km: 10–15% slower than recent long/easy pace
         minRuns: 2, minMin: 30, longest: 3 },
  t1: 5, t2: 3,                         // transition minutes
  roundTo: 5,                           // headline rounded to 5 min; legs to the minute
};
// Heat: Garmin temperature when the session has it, else Open-Meteo for IRONMAN_LOCATION (config.js).
const HEAT = {
  hot: 27,                // feels-like °C at or above this = hot
  hrUp: 3,                // bpm above my usual for that sport = "higher HR"
  paceDown: 0.03,         // 3% slower than my usual = "slower pace"
};

// ---------- state ----------
let D = null, SRC = 'loading', NOTE = '', DB = null, META = null, SES = {}, DAY = {}, HIST = [], UPD = [];
const API = window.IRONMAN_API || ''; // set in config.js on the standalone site; empty inside Claude
let LOST = [], LOADERR = ''; // what the last load missed: entries that were there before (see Coach.guard), and the Sheet's own answer when it could not be read
let metaLen = 0; // characters in the cell that holds the plan. A cell takes 50,000
let heard = null; // the last day the coach wrote anything about
let FEED = null; // Garmin's own numbers, when IRONMAN_FEED is set in config.js (see feed.js)
let weekSel = null, range = '12w';
const ROs = [];

function assemble() {
  const flat = o => Object.keys(o).sort().flatMap(k => arr(o[k]));
  D = { ...META, sessions: flat(SES), daily: flat(DAY) };
  norm();
}
// What every other part of the app relies on: clean rows, the coach's entries read and put right, Garmin's own numbers over them, then what nobody wrote is worked out.
let normed = ''; // the day it was last done
function norm() {
  normed = today(); metaLen = JSON.stringify({ ...D, sessions: 0, daily: 0 }).length;
  heard = Feed.read(D, normed, { feed: FEED, off: offMarks(), without: awayMarks(), answers: answers(), now: nowMin() });
  phoneNote();
}
// Work it all out again from what the coach wrote, after something on this phone changed.
let RAW = null; // what the coach wrote, as it came last. The copy on the phone can be older, when there was no room to save
function again() {
  const raw = SRC === 'api' || SRC === 'cache' ? (RAW ? JSON.parse(RAW) : saved()) : null;
  if (raw) { D = raw; norm(); } else if (SRC === 'db') assemble(); else if (SRC === 'sample') { D = makeSample(); norm(); } else if (D) norm();
}
// The app often stays open for hours, or overnight. It starts the new day by itself, and draws again what goes by the clock (tonight, what is left to eat, what the coach
// still owes), also with no connection and when the coach has written nothing. Not while a sheet is open or something is being typed.
let drawn = 0;
const turned = () => D.sessions.some(s => s.date === normed && s.status === 'planned' && !!s.now?.late !== !!Coach.nowOf({ ...D, clock: nowMin() }, s, normed)?.late); // the hour came from which the day counts without a session nobody logged
function wake() {
  if (document.hidden || !D) return; const read = normed !== today() || turned();
  if (late || read) redraw(read); else if (Date.now() - drawn > 6e5 && !DDS.length && !typing()) render();
}
// A draw that nobody asked for (a new day, news from the Sheet, from Garmin or about the weather) waits until the typing is over: it would close the keyboard of the phone.
let late = 0; // 1: draw, 2: read the data again and draw
const typing = () => !!document.activeElement?.matches?.('input, textarea, select');
function redraw(read) { late = Math.max(late, read ? 2 : 1); if (typing()) return; const all = late > 1; late = 0; if (all) again(); render(); }
document.addEventListener('focusout', () => setTimeout(() => { if (late) redraw(); }, 400));
document.addEventListener('visibilitychange', wake); setInterval(() => { wake(); syncLine(); dialTick(); }, 30000); $('#tSync').addEventListener('click', () => syncAsk());
function useSample(msg) { D = makeSample(); norm(); SRC = 'sample'; NOTE = msg; render(); }

// ---------- derived ----------
const weekRange = n => Coach.weekRange(D, n);
function curWeekNo() {
  const t = today();
  const w = D.weeks.find(x => x.start && x.end && x.start <= t && t <= x.end);
  if (w) return w.week;
  if (isNum(D.current?.week)) return D.current.week;
  const s = pd(D.plan?.start_date); return s ? Math.max(1, Math.floor((pd(t) - s) / 864e5 / 7) + 1) : 1;
}
const phaseById = id => D.phases.find(p => p.id === id) || null;
const phaseIdx = id => Math.max(0, D.phases.findIndex(p => p.id === id));
const PH_COL = ['#64748b', '#93a4ba', '#c8d3e0', '#f1f5f9', '#cbd5e1', '#94a3b8'];
const phCol = id => PH_COL[phaseIdx(id) % PH_COL.length];
// Sessions between two dates. For a whole plan week it also honours session.week, so a session moved past Saturday still counts for its own week.
const sesIn = (a, b) => { const w = D.weeks.find(x => x.start === a && x.end === b); return w ? Coach.weekSes(D, w.week) : D.sessions.filter(s => s.date >= a && s.date <= b); };
const lastDaily = () => { const t = today(); for (let i = D.daily.length - 1; i >= 0; i--) if (D.daily[i].date <= t && Coach.hasMorning(D.daily[i])) return D.daily[i]; return null; };

// ---------- header ----------
function header() {
  $('#tName').textContent = D.plan?.name || 'Training';
  const n = curWeekNo(), w = D.weeks.find(x => x.week === n);
  const ph = phaseById(w?.phase ?? D.current?.phase);
  const rec = w ? w.recovery_week : D.current?.recovery_week;
  $('#tWeek').dataset.dd = 'wk:' + n;
  $('#tWeek').textContent = `Week ${n}${D.weeks.length ? ' of ' + D.weeks.length : ''}${ph ? ' · ' + ph.name : ''}${rec ? ' · Recovery' : ''}`;
  const tgt = D.plan?.race?.date ? pd(D.plan.race.date) : null;
  const days = tgt ? Math.round((tgt - pd(today())) / 864e5) : null;
  $('#tCd').textContent = days != null && days >= 0 ? `${days} days to ${D.plan.race.name || 'race'}` : '';
  syncLine();
}

// When the watch last synced, on every screen. A tap asks Garmin again. Green up to half an hour, yellow up to three hours, then red. Red too when the script has had no answer from Garmin for six hours: then the watch is not the reason, and the line says so.
// Opening Garmin Connect is what syncs the watch. So on a phone a yellow or red line is a link to it, and back here the site asks Garmin by itself until the new sync is in.
let syncing = false, chasing = false, asked = 0;
const TRIP = 'im_trip', syncAt = () => arr(FEED?.days).map(g => g?.sync_local || '').sort().pop() || '', onPhone = matchMedia('(pointer: coarse)').matches; // trip: { at, was }, when you left for Garmin Connect, and the sync the line showed
function syncLine() {
  const ask = $('#tSync'), go = $('#tOpen'), y = String(D?.feed?.sync || ''); if (!ask || syncing) return; ask.hidden = go.hidden = true; if (!/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(y)) return;
  const d = y.slice(0, 10), h = y.slice(11, 16), t = today(), m = Math.round((pd(t) - pd(d)) / 864e5) * 1440 + nowMin() - Coach.toMin(h);
  const ago = m < 0 ? '' : m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : '', at = d === t ? h : d === ymd(addD(pd(t), -1)) ? `yesterday ${h}` : `${fd(d, { weekday: 'short', day: 'numeric', month: 'short' })}, ${h}`;
  const dead = feedOld() >= 6, link = onPhone && !dead && m > 30, el = link ? go : ask, say = chasing ? ['Waiting for the new sync…'] : dead ? ['Garmin is not answering', `last sync ${at}`] : [`${link ? 'Synced' : 'Watch synced'} ${at}`, ago];
  el.hidden = false; el.classList.toggle('on', chasing); el.classList.toggle('old', !dead && m > 30 && m < 180); el.classList.toggle('bad', dead || m >= 180); el.querySelector('.tx').textContent = say.filter(Boolean).join(' · '); el.setAttribute('aria-label', `${say.filter(Boolean).join(', ')}. ${link ? 'Open Garmin Connect to sync the watch' : 'Check again'}`);
}
$('#tOpen').addEventListener('click', () => keep.set(TRIP, { at: Date.now(), was: syncAt() }));
// Back from Garmin Connect. The watch needs a moment, and the script asks Garmin no more than once a minute, so up to three times.
async function syncWait() {
  const T = keep.get(TRIP); if (!T || chasing || !FURL) return; if (Date.now() - T.at > 6e5) return keep.set(TRIP, null);
  chasing = true; syncLine();
  try { await feeding; for (let i = 0; i < 3 && syncAt() === T.was; i++) { const rest = asked + 62e3 - Date.now(); if (rest > 0) await new Promise(r => setTimeout(r, rest)); await feedLoad(true); } } finally { chasing = false; keep.set(TRIP, null); syncLine(); }
}
async function syncAsk() {
  if (syncing || !API) return; syncing = true; const el = $('#tSync');
  try { await userRefresh((txt, spin) => { el.classList.toggle('on', spin); el.querySelector('.tx').textContent = txt; }); await new Promise(r => setTimeout(r, 1200)); } finally { syncing = false; el.classList.remove('on'); syncLine(); }
}

// ---------- session card ----------
// ---------- planned workout: clear layout ----------
// Uses session.workout when the coach sends it (see BOT_API.md); otherwise reads the plain description as best it can.
// Each step gets chips (zone, HR, power, pace, RPE, cadence) and its rest; zone ranges come from D.zones when only a zone is given.
const WK_KIND = { warmup: 'Warm-up', work: 'Main set', main: 'Main set', drills: 'Drills', recovery: 'Easy', steady: 'Steady', set: 'Set', cooldown: 'Cool-down' };
const ZCOL = ['#64748b', '#60a5fa', '#22c55e', '#facc15', '#fb923c', '#ef4444'];
const dashes = t => String(t).replace(/\s*-\s*(?=\d)/g, '–').replace(/<=\s*/g, '≤ ').replace(/>=\s*/g, '≥ ');
// Two numbers as a range. With only one of them: "100+" or "up to 90".
const rangeTxt = v => !Array.isArray(v) ? String(v) : isNum(v[0]) && isNum(v[1]) ? `${v[0]}–${v[1]}` : isNum(v[0]) ? `${v[0]}+` : isNum(v[1]) ? `up to ${v[1]}` : '';
const rng = (v, u) => Array.isArray(v) ? (v.length === 2 && v.filter(isNum).length === 1 ? `${isNum(v[1]) ? '≤' : '≥'} ${isNum(v[1]) ? v[1] : v[0]} ${u}` : v.filter(isNum).length === 2 ? `${v[0]}–${v[1]} ${u}` : null) : isNum(v) ? `≤ ${v} ${u}` : (v ? dashes(v) + (/\d$/.test(String(v)) ? ` ${u}` : '') : null);
// "Z3 (HR) / Z1 (pace)" names two zones for one easy step. It shows as an effort word, not as a zone colour that says "hard".
const TWO_ZONES = /Z\s*[1-5]\b[^/]*\/\s*Z\s*[1-5]/i;
const ALL_OUT = /\ball[- ]out\b/i;
const stepZ = x => TWO_ZONES.test(x?.zone || '') ? null : zNum(x?.zone);
// The coach's steps, minus a pace copied by mistake from the easy steps onto a hard one (the data check lists it for the coach).
const stepsOf = s => { const L = s.workout && typeof s.workout === 'object' ? arr(s.workout.steps) : [], F = L.filter(Boolean); return L.map(x => x && Coach.wrongPace(F, x) ? { ...x, pace: null } : x); };
// "70 min" next to "70 min easy, flat" says the same thing twice.
// "Rep 1: 6 min hard" is the coach's own numbering of reps that are written one by one.
const unNum = t => String(t || '').replace(/^(?:rep|interval|round|recovery|rest)\s*\d+\s*[:.)-]?\s*/i, '');
const noAmt = (text, amt) => { if (!amt) return text; const re = amt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\bs$/, 's(?:ec(?:onds)?)?').replace(/(\d)(?=\d{3}\b)/g, '$1,?').replace(/\s*×\s*/, '\\s*[x×]\\s*').replace(/\s+/g, '\\s*'); return text.replace(new RegExp(`^~?${re}\\b[\\s,:]*`, 'i'), ''); };
const zNum = z => { const m = String(z || '').match(/Z\s*([1-5])/i); return m ? +m[1] : null; };
const secTxt = s => s >= 60 ? (s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min` : `${s / 60} min`) : `${s} s`;
// HR and power for a zone, from the zones in effect on that date (Coach.zonesAt).
function zoneFill(sport, z, date) {
  const Z = Coach.zonesAt(D, sport, date), k = 'z' + z, o = {};
  if (!z || (sport !== 'run' && sport !== 'bike')) return o;
  const hr = Z.hr?.[k]; if (Array.isArray(hr)) o.hr = hr[1] == null ? `${hr[0]}+ bpm` : hr[0] ? hr : hr[1]; else if (sport === 'bike' && z === 2 && isNum(Z.cap)) o.hr = Z.cap;
  if (sport === 'run' && Z.pace?.[k]) o.pace = Z.pace[k];
  if (sport === 'bike') { if (Array.isArray(Z.power?.[k])) o.w = Z.power[k]; else if (z === 2 && Z.z2w) o.w = Z.z2w; }
  return o;
}
// One step, as the view draws it: chips + rest + a level for the intensity graph.
function mkStep(sport, x, date) {
  const two = TWO_ZONES.test(x.zone || ''), ch = [], z = stepZ(x), max = ALL_OUT.test(x.text || ''), zf = max ? {} : zoneFill(sport, z, date); // a test is all out: no range to aim for
  if (two) ch.push(['Effort', x.kind === 'work' && !/\beasy\b/i.test(x.text || '') ? 'Steady' : 'Easy', ZCOL[2]]); else if (max) ch.push(['Effort', 'All out']); else if (z) ch.push(['Zone', `Z${z}`, ZCOL[z]]);
  const hr = x.hr_bpm ?? x.hr ?? zf.hr; if (hr != null && hr !== '') ch.push(['HR', rng(hr, 'bpm')]);
  const ftp = Coach.zonesAt(D, 'bike', date).ftp;
  const pw = x.power_w ?? x.power ?? (Array.isArray(x.pct_ftp) && isNum(ftp) ? x.pct_ftp.map(p => Math.round(p / 100 * ftp)) : null) ?? zf.w;
  if (pw != null && pw !== '') ch.push(['Power', Array.isArray(pw) ? rng(pw, 'W') : isNum(pw) ? `${pw} W` : dashes(pw)]);
  if (Array.isArray(x.pct_ftp)) ch.push(['FTP', `${x.pct_ftp[0]}–${x.pct_ftp[1]}%`]);
  const pace = x.pace || zf.pace; if (pace) ch.push(['Pace', dashes(pace)]);
  if (x.rpe != null && x.rpe !== '') ch.push(['RPE', dashes(x.rpe)]);
  const cad = x.cadence_rpm ?? x.cadence; if (cad != null) ch.push([sport === 'run' ? 'Cadence' : 'RPM', rangeTxt(cad)]);
  if (x.target) ch.push(['Target', dashes(x.target)]);
  for (let i = ch.length; i--;) if (ch[i][1] == null || ch[i][1] === '') ch.splice(i, 1); // never a chip with a name and no value
  const reps = isNum(x.reps) && x.reps > 1 ? x.reps : 1;
  const dur = isNum(x.min) ? x.min * 60 : isNum(x.sec) ? x.sec : isNum(x.m) ? x.m * 1.3 : isNum(x.km) ? x.km * 330 : secOf(x.amt) || 60;
  const restS = isNum(x.rest_sec) ? x.rest_sec : secOf(x.rest);
  const rest = x.rest || (isNum(x.rest_sec) ? secTxt(x.rest_sec) : '');
  const kind = WK_KIND[x.kind] ? x.kind : 'work';
  const rpeN = parseFloat(String(x.rpe ?? '').split(/[-–]/).pop());
  const lvl = z || (isNum(rpeN) ? Math.max(1, Math.min(5, Math.round(rpeN / 2))) : { warmup: 1.6, cooldown: 1.2, recovery: 1.2, drills: 2.2, steady: 2.4, set: 3, work: 4 }[kind]);
  return { kind, kl: x.label || x.kl || '', amt: x.amt || '', text: noAmt(unNum(x.text), x.amt), ch, rest, restS, note: x.note || '', reps, dur, lvl, z };
}
function wkOf(s) {
  const w = s.workout, sp = s.sport;
  if (w && typeof w === 'object') {
    const T = w.targets || {}, tg = [];
    if (T.hr_bpm != null) tg.push(['HR', rng(T.hr_bpm, 'bpm')]);
    if (T.pace) tg.push(['Pace', dashes(T.pace)]);
    if (T.power_w != null) tg.push(['Power', Array.isArray(T.power_w) ? rng(T.power_w, 'W') : isNum(T.power_w) ? `${T.power_w} W` : dashes(T.power_w)]);
    if (T.zone) tg.push(['Zone', String(T.zone)]);
    const tc = T.cadence_rpm ?? T.cadence; if (tc != null) tg.push([sp === 'run' ? 'Cadence' : 'RPM', rangeTxt(tc)]);
    if (T.rpe != null) tg.push(['RPE', dashes(T.rpe)]);
    if (T.rounds != null) tg.push(['Rounds', String(T.rounds)]);
    if (T.reps != null) tg.push(['Reps', dashes(T.reps)]);
    if (T.rest != null) tg.push(['Rest', isNum(T.rest) ? secTxt(T.rest) : dashes(T.rest)]);
    if (isNum(T.distance_m)) tg.push(['Distance', `${T.distance_m.toLocaleString('en-US')} m`]);
    if (isNum(T.distance_km)) tg.push(['Distance', `${T.distance_km} km`]);
    const steps = stepsOf(s).filter(Boolean).map((x, i) => {
      const unit = isNum(x.min) ? (Number.isInteger(x.min) ? `${x.min} min` : secTxt(Math.round(x.min * 60))) : isNum(x.sec) ? `${x.sec} s` : isNum(x.m) ? `${x.m} m` : isNum(x.km) ? `${x.km} km` : '';
      return { ...mkStep(sp, { ...x, amt: (isNum(x.reps) && x.reps > 1 ? `${x.reps} × ` : '') + unit }, s.date), i };
    });
    return { goal: w.goal || '', tg: tg.filter(x => x[1]), steps, cond: arr(w.conditions).filter(Boolean), notes: arr(w.notes).filter(Boolean), garmin: w.garmin || '' };
  }
  return wkParse(s.description || '', sp, s.date);
}
function wkParse(text, sport, date) {
  let t = String(text), garmin = '', m;
  t = t.replace(/\s*\(Garmin:\s*([^)]+)\)\s*/i, (_, g) => { garmin = g.trim(); return ' '; }).trim();
  const tg = [];
  if ((m = t.match(/~\s*([\d,]{3,6})\s*m\b/))) tg.push(['Distance', `${m[1]} m`]);
  const sents = t.split(/(?<=\.)\s+(?=[A-Z(])/).map(x => x.trim()).filter(Boolean);
  const steps = [], notes = [], cond = []; let goal = '';
  for (let x of sents) {
    // Strength/rings: "(1) a + b; (2) c + d ..."
    const sets = [...x.matchAll(/\((\d+)\)\s*([^;()]+?)\s*(?=;|\(\d+\)|\.?$)/g)];
    if (sets.length >= 2) { sets.forEach(k => steps.push(mkStep(sport, { kind: 'set', label: `Superset ${k[1]}`, text: cap1(k[2].replace(/\.$/, '')) }, date))); continue; }
    let body = x.replace(/\.$/, ''), lab = '';
    const pm = body.match(/^([A-Za-z][^:]{0,40}):\s*(.+)$/); if (pm) { lab = pm[1]; body = pm[2]; }
    if (/supersets?|rounds|reps per/i.test(x) && /^\d/.test(body)) {
      if ((m = body.match(/(\d+)\s*rounds/i))) tg.push(['Rounds', m[1]]);
      if ((m = body.match(/(\d+\s*[-–]\s*\d+|\d+)\s*reps/i))) tg.push(['Reps', dashes(m[1].replace(/\s/g, ''))]);
      if ((m = body.match(/(\d+)\s*supersets?/i))) tg.push(['Supersets', m[1]]);
      if (lab) goal = goal || lab;
      continue;
    }
    const parts = body.split(/;\s*|,\s+(?=~?\d)/).map(p => p.trim()).filter(Boolean);
    const st = parts.filter(p => /^~?\d/.test(p));
    if (st.length && /^~?\d/.test(parts[0]) && st.length >= parts.length - 1) {
      if (lab && !/^(swim|run|bike|ride)\b/i.test(lab)) goal = goal || lab;
      parts.forEach(p => { if (/^~?\d/.test(p)) steps.push(stepOf(p, sport, date)); else notes.push(cap1(p)); });
      continue;
    }
    // Loose targets in a note ("No aids, RPE 5") belong to the whole session.
    if ((m = x.match(/RPE\s*(\d+(?:\s*[-–]\s*\d+)?)/i))) tg.push(['RPE', dashes(m[1])]);
    (/\bonly after\b|\botherwise\b|\bif not\b|\bmoves? to\b|\bshifts?\b/i.test(x) ? cond : notes).push(x.replace(/\.$/, ''));
  }
  if (steps.length > 2 && steps[steps.length - 1].kind === 'recovery') steps[steps.length - 1].kind = 'cooldown';
  return { goal, tg, steps, cond, notes, garmin };
}
// "3 x 400 @ 2:00/100 m (CSS+8 s) with 30 s rest" -> amount, target, rest, plus zone/HR/power/RPE read from the text.
function stepOf(p, sport, date) {
  let x = p.replace(/\.$/, ''), rest = '', target = '', note = '', m;
  const all = p.toLowerCase(), o = {};
  if ((m = p.match(/\bZ([1-5])\b(?!\s*\+)/))) o.zone = 'Z' + m[1];
  if ((m = p.match(/HR\s*(<=|≤|<)\s*(\d{2,3})/i))) o.hr = +m[2];
  else if ((m = p.match(/HR\s*(\d{2,3})\s*[-–]\s*(\d{2,3})/i))) o.hr = [+m[1], +m[2]];
  if ((m = p.match(/(\d{2,3})\s*[-–]\s*(\d{2,3})\s*W\b/))) o.power = [+m[1], +m[2]];
  else if ((m = p.match(/(\d{2,3})\s*W\b/))) o.power = +m[1];
  if (/watts? (are|is) whatever|ignore (the )?watts|no power target/i.test(p)) o.power = ''; // coach says power doesn't matter here
  if ((m = p.match(/RPE\s*(\d+(?:\s*[-–]\s*\d+)?)/i))) o.rpe = m[1].replace(/\s/g, '');
  if ((m = p.match(/(\d:\d\d(?:\s*[-–]\s*\d:\d\d)?)\s*\/\s*(km|100\s*m)/))) o.pace = dashes(m[1].replace(/\s/g, '')) + (m[2] === 'km' ? ' /km' : ' /100m');
  x = x.replace(/\s*\bwith\s+(.+?)\s+rest\b/i, (_, r) => { rest = r; return ''; });
  const at = x.indexOf('@'); if (at >= 0) { target = x.slice(at + 1).trim(); x = x.slice(0, at).trim(); const tc = target.indexOf(', '); if (tc > 0) { note = target.slice(tc + 2); target = target.slice(0, tc); } }
  const cm = x.indexOf(', '); if (cm > 0) { note = [x.slice(cm + 2), note].filter(Boolean).join(', '); x = x.slice(0, cm); }
  // Targets already shown as chips don't need repeating in the note or target text.
  const strip = t => t.replace(/\bHR\s*(<=|≤|<)?\s*\d{2,3}(\s*[-–]\s*\d{2,3})?/gi, '').replace(/\bZ[1-5]\b(?!\s*\+)/g, '').replace(/\d:\d\d(\s*[-–]\s*\d:\d\d)?\s*\/\s*(km|100\s*m)/g, '').replace(/RPE\s*\d+(\s*[-–]\s*\d+)?/gi, '').replace(/^[\s,;·]+|[\s,;·]+$/g, '').replace(/\s*,\s*,/g, ',');
  const tgt = strip(target).replace(/^\(|\)$/g, '');
  note = strip(note);
  const mm = x.match(/^~?((?:\d+\s*[x×]\s*)?\d[\d,.]*(?:\s*(?:min|sec|s|m|km)\b)?)\s*(.*)$/i);
  let amt = mm ? mm[1].replace(/\s*[x×]\s*/, ' × ') : '', label = mm ? strip(mm[2]) : strip(x);
  if (sport === 'swim' && amt && !/[a-z]$/i.test(amt)) amt += ' m';
  const kind = /warm/.test(all) ? 'warmup' : /cool/.test(all) ? 'cooldown' : /drill/.test(all) ? 'drills' : /×| x |@|max|hard|threshold|tempo|interval|effort/.test(all) ? 'work' : /\beasy\b|recover/.test(all) ? 'recovery' : 'steady';
  label = label.replace(/^(warm-?up|cool-?down)\b\s*/i, '').trim();
  const rm = amt.match(/^(\d+)\s*×\s*(.+)$/), reps = rm ? +rm[1] : 1, one = rm ? rm[2] : amt;
  const om = one.match(/^([\d,.]+)\s*(min|sec|s|m|km)?$/i), n = om ? parseFloat(om[1].replace(',', '')) : null, u = om ? (om[2] || (sport === 'swim' ? 'm' : 'min')).toLowerCase() : null;
  return mkStep(sport, { ...o, kind, amt, text: label, target: tgt && tgt !== o.pace ? tgt : '', rest: rest ? dashes(rest) : '', note: note ? dashes(note) : '', reps,
    min: u === 'min' ? n : undefined, sec: u === 's' || u === 'sec' ? n : undefined, m: u === 'm' ? n : undefined, km: u === 'km' ? n : undefined }, date);
}
const stepCol = x => x.z ? ZCOL[x.z] : x.kind === 'warmup' ? ZCOL[1] : x.kind === 'cooldown' || x.kind === 'recovery' ? ZCOL[0] : x.kind === 'drills' ? '#a78bfa' : ZCOL[Math.min(5, Math.round(x.lvl))];
// ---------- a planned workout, drawn ----------
// Reps the coach wrote one by one become one line: "4 × 6 min, 2 min easy between". Only reps that are exactly the same are joined.
function packSteps(steps) {
  const key = x => [x.kind, x.amt, x.text, x.rest, x.note, ...x.ch.map(c => c[0] + c[1])].join('~'), same = (x, y) => x && y && key(x) === key(y), out = [];
  for (let i = 0; i < steps.length;) {
    const a = steps[i], r = steps[i + 1]?.kind === 'recovery' ? steps[i + 1] : null, gap = r ? 2 : 1; let k = 1;
    if (a.reps === 1 && a.amt && !['warmup', 'cooldown', 'recovery'].includes(a.kind)) while (same(a, steps[i + k * gap]) && (!r || same(r, steps[i + (k - 1) * gap + 1]))) k++;
    if (k < 2) { out.push(a); i++; continue; }
    out.push({ ...a, reps: k, amt: `${k} × ${a.amt}`, rest: r ? `${r.amt} ${/rest|stand|stop/i.test(r.kl + r.text) ? 'rest' : 'easy'}` : a.rest, restS: r ? r.dur : a.restS });
    i += (k - 1) * gap + 1;
  }
  return out;
}
// A step in a few words, without the numbers that stand beside it: "Rep 1: 6 min at threshold effort, HR cap 180" -> "Threshold effort".
function stepSay(x) {
  const t = x.text.replace(/^(?:at|of|in)\s+/i, '').split(/,\s+|;\s+/).filter(p => !/^(?:hr|heart rate)\b[^a-z]*(?:up to|cap|under|max|below)?\s*\d/i.test(p) && !/^cadence\b.*\d/i.test(p) && !/^\d{2,3}\s*[-–]\s*\d{2,3}\s*W$/i.test(p)).join(', ').trim();
  const edge = (x.kind === 'warmup' || x.kind === 'cooldown') && !/warm|cool/i.test(t);
  return edge ? `${WK_KIND[x.kind]}${t ? `: ${t[0].toLowerCase()}${t.slice(1)}` : ''}` : cap1(t) || cap1(unNum(x.kl)) || WK_KIND[x.kind] || '';
}
// The blocks of a session, like the watch draws them: width = time, height = effort, colour = zone.
function shape(steps) {
  const S = [];
  for (const x of steps) for (let i = 0; i < x.reps; i++) { S.push([x.dur, x.lvl, stepCol(x)]); if (x.restS && i < x.reps - 1) S.push([x.restS, .8, '#475569']); }
  return S.length < 2 || steps.every(x => x.kind === 'set') ? '' : `<div class="shp" aria-hidden="true">${S.map(([d, l, c]) => `<i style="flex:${Math.max(1, Math.round(d))};height:${Math.max(14, Math.round(l / 5 * 100))}%;background:${c}"></i>`).join('')}</div>`;
}
// The numbers to carry into a session, most important first. was: the planned time when this morning makes it shorter.
function figList(s, adj) {
  const w = wkOf(s), sp = s.sport, P = packSteps(w.steps), hard = ['quality', 'test'].includes(kindOf(s)), soft = x => ['warmup', 'cooldown', 'recovery'].includes(x.kind);
  const set = P.find(x => x.reps > 1 && !soft(x)), core = set || P.filter(x => !soft(x)).sort((a, b) => b.dur * b.reps - a.dur * a.reps)[0] || null, L = [];
  const tgt = k => core?.ch.find(c => c[0] === k)?.[1] || w.tg.find(c => c[0] === k)?.[1] || null, num = v => v && String(v).replace(/\s*(bpm|W|\/km|\/100\s?m)$/i, '');
  const add = (v, l, o) => { if (v) L.push({ v, l, ...o }); }, e = Coach.expectedKm(D, s), min = isNum(adj?.min) && s.planned_min > adj.min ? adj.min : null, km = e && (min ? e.km * min / s.planned_min : e.km);
  const time = () => isStrength(s) || isExtra(s) ? add(s.planned_min > 0 ? String(min ?? s.planned_min) : '', 'minutes') : add(hm(min ?? s.planned_min), 'time', min ? { was: hm(s.planned_min) } : {}), dist = () => e && (sp === 'swim' ? add(`${e.by === 'usual' || min ? '~' : ''}${(e.by === 'usual' || min ? Math.round(km * 20) * 50 : Math.round(km * 1000)).toLocaleString('en-US')}`, 'metres') : add(`~${km >= 20 ? Math.round(km) : r1(km)}`, 'km, expected'));
  const pace = () => sp === 'run' && !hard ? add(num(paceTxt(s) || tgt('Pace')), 'min/km, expected') : add(num(tgt('Pace')), sp === 'swim' ? 'per 100 m' : 'min/km'), hr = () => add(adj?.hr ? `≤ ${adj.hr}` : num(tgt('HR')), 'bpm'), reps = () => set && add(set.amt.replace(/ (min|m|s)$/, ''), `${{ min: 'min', m: 'metres', s: 'sec' }[/ (min|m|s)$/.exec(set.amt)?.[1]] || ''}, main set`.replace(/^, /, ''));
  const cad = () => add(num(tgt(sp === 'run' ? 'Cadence' : 'RPM')), sp === 'run' ? 'steps/min' : 'rpm'), pw = () => add(num(tgt('Power')), 'watts'), rest = (...K) => K.forEach(k => { const v = w.tg.find(c => c[0] === k)?.[1]; add(k === 'Rest' ? String(v || '').replace(/^([\d.–-]+ ?(?:s|sec|min)) between\b.*$/i, '$1') : v, k.toLowerCase()); });
  const top = P.filter(x => ALL_OUT.test(x.text) || x.ch.some(c => c[1] === 'All out')), test = () => top.length && add(top.map(x => x.amt.replace(/ (min|m)$/, '')).join(' + '), `${/ m$/.test(top[0].amt) ? 'metres' : 'min'}, all out`);
  for (const f of top.length ? [time, test, dist] : sp === 'swim' ? [dist, reps, pace, time] : sp === 'run' ? (hard ? [time, reps, hr, pace, dist, cad] : [time, hr, dist, pace, cad]) : sp === 'bike' ? (hard ? [time, reps, pw, cad, hr, dist] : [time, hr, pw, cad, dist]) : [time, dist, () => rest('Rounds', 'Reps', 'Rest')]) f();
  if (L.length < 4 && core?.ch.some(c => c[0] === 'RPE')) add(tgt('RPE'), 'effort, of 10');
  return L;
}
// Supersets that all say the same thing become one line ("3 supersets"), without repeating the rounds and reps shown above them.
function groupSets(w) {
  const has = k => w.tg.some(x => x[0] === k), short = has('Rounds') && has('Reps'), out = [];
  for (const x0 of w.steps) {
    const x = short && x0.kind === 'set' ? { ...x0, text: cap1(x0.text.split(';')[0].trim()) } : x0, p = out[out.length - 1];
    if (p && x.kind === 'set' && p.kind === 'set' && p.text === x.text && p.rest === x.rest && p.note === x.note) p.n++; else out.push({ ...x, n: 1 });
  }
  return out;
}
// Figures with a small word under each. A long value gets smaller figures, so it never runs into the next one. cols: a grid of two or three, instead of what suits their number.
// cols 'mix': rows of two and three, so that none is left half empty. The first figures are the ones that matter most, so the rows of two come first.
const MIX = { 4: [2, 2], 5: [2, 3], 7: [2, 2, 3], 8: [2, 3, 3], 10: [2, 2, 3, 3], 11: [2, 3, 3, 3] }, mixAt = n => (MIX[n] || []).flatMap(r => Array.from({ length: r }, (_, i) => `${r === 2 ? ' h' : ''}${i ? '' : ' f'}`));
const figBox = (L, cols) => L.length ? (M => `<div class="figs ${M.length ? 'mx' : cols ? { 2: 'n4', 3: 'n3 g3', mix: 'n3 g3' }[cols] : `n${Math.min(L.length, 5)}`}">${L.map((f, i) => `<div class="${String(f.v).length + (f.was ? String(f.was).length : 0) > 8 ? 'lv' : ''}${M[i] || ''}"${f.dd ? ddA(f.dd) : ''}><b>${f.was ? `<s>${esc(f.was)}</s> ` : ''}${esc(f.v)}</b><small>${esc(f.l)}</small>${f.d ? `<small class="d">${esc(f.d)}</small>` : ''}</div>`).join('')}</div>`)(cols === 'mix' ? mixAt(L.length) : []) : '';
// A step note of up to NOTE_MAX characters is a cue and stays on the step. Longer ones are the coach's reasoning: they fold away in the detail sheet.
const NOTE_MAX = 70, AIM = { run: ['HR', 'Pace'], bike: ['Power', 'HR'], swim: ['Pace', 'RPE'] };
// One row per step: how long, what, and the target. full: the sheet adds the remaining targets and the coach's cue.
function stepRows(s, w, full, cut = {}) {
  const P = packSteps(groupSets(w)), sp = s.sport;
  return `<ol class="sgl">${P.map(x => { const aim = (AIM[sp] || ['HR', 'RPE']).map(k => x.ch.find(c => c[0] === k)).filter(Boolean), two = aim.length ? aim : x.ch.filter(c => ['RPE', 'Effort', 'Target'].includes(c[0])).slice(0, 1), more = full ? x.ch.filter(c => !two.includes(c)).map(([k, v]) => /^(Cadence|RPM)$/.test(k) ? `${v} ${k === 'RPM' ? 'rpm' : 'steps/min'}` : k === 'RPE' ? `effort ${v} of 10` : k === 'FTP' ? `${v} of FTP` : v) : [];
    const short = x.reps === 1 && cut[x.i] && Math.round(cut[x.i]) < Math.round(x.dur) ? `<s>${esc(x.amt)}</s> ${Math.round(cut[x.i] / 60)} min` : esc(x.amt), name = x.n > 1 ? `${x.n} ${/superset/i.test(x.kl) ? 'supersets' : 'sets'}` : x.kind === 'set' ? x.kl : '';
    const sub = [x.rest ? `${esc(x.rest)}${/\b(rest|easy|jog)\b/i.test(x.rest) ? '' : ' rest'}${x.reps > 1 ? ' between' : ''}` : '', ...more.map(esc), full && x.note && x.note.length <= NOTE_MAX ? esc(x.note) : ''].filter(Boolean);
    return `<li style="--k:${x.kind === 'set' && !x.z ? sc(sp) : stepCol(x)}"${x.amt ? '' : ' class="na"'}>${x.amt ? `<b>${short}</b>` : ''}<div>${name ? `<b>${esc(name)}</b> ` : ''}${esc(stepSay(x))}${sub.length ? `<small>${sub.join(' · ')}</small>` : ''}</div>${two.length ? `<em>${two.map(([, v]) => `<span>${esc(v)}</span>`).join('')}</em>` : ''}</li>`; }).join('')}</ol>`;
}
// The distance a planned session should come to: "~9.4 km", or metres in the pool.
const distTxt = s => { const e = Coach.expectedKm(D, s); return !e ? '' : s.sport === 'swim' ? `~${(Math.round(e.km * 20) * 50).toLocaleString('en-US')} m` : `~${e.km >= 20 ? Math.round(e.km) : r1(e.km)} km`; };
// The pace the heart rate of a planned run should give, to the nearest 5 seconds: "5:05–5:35 /km".
const paceTxt = s => { const p = Coach.expectedKm(D, s)?.pace, r = v => mss(Math.round(v / 5) * 5); return !p ? '' : r(p.fast) === r(p.slow) ? `~${r(p.mid)} /km` : `${r(p.fast)}–${r(p.slow)} /km`; };
// The whole workout. card: the short version for a card. adj: what today leaves of it (adjOf); its new length replaces the planned one.
function wkView(s, card, adj) {
  const w = wkOf(s), cut = {}, plan = (s.status || 'planned') === 'planned', asked = adj || (s.date === today() && D.daily.some(x => x.date === s.date && x.readiness_flag)), F = figList(s, adj);
  if (isNum(adj?.min)) for (const g of Coach.segments(s, { min: adj.min })) if (g.sec && g.k !== 'rest') cut[g.step] = g.sec;
  const one = w.steps.length === 1 && w.steps[0].kind !== 'set', cue = !one ? '' : isNum(adj?.min) && adj.min < 75 ? stepSay(w.steps[0]).replace(/,?\s*carbs\b[^.,;]*/i, '') : stepSay(w.steps[0]), cond = w.cond.filter(c => !(card || asked) || !/\b(green|yellow|red)\b/i.test(c));
  const more = w.steps.filter(x => x.note && x.note.length > NOTE_MAX).map(x => [unNum(x.kl) || WK_KIND[x.kind] || '', x.note]).concat(w.notes.map(n => ['', n])), uniq = more.filter(([k, n], i) => more.findIndex(m => m[0] === k && m[1] === n) === i);
  if (!w.steps.length && !F.length) return s.description ? `<div class="desc">${esc(s.description)}</div>` : '';
  const lone = card && F.length === 1 && cue ? `${F[0].v} ${F[0].l}. ` : ''; // one number does not need a grid of its own
  return `<div class="wo">${lone ? '' : figBox(card ? F.slice(0, 4) : F)}${isStrength(s) ? '' : shape(w.steps)}
    ${w.steps.length && !one ? stepRows(s, w, !card, cut) : ''}${cue && !(card && cue.length < 6) ? `<p class="cue">${esc(lone + cue)}.${one && !card && w.steps[0].note && w.steps[0].note.length <= NOTE_MAX ? ` ${esc(w.steps[0].note)}` : ''}</p>` : ''}
    ${plan && cond.length ? `<div class="cnd">${card ? '' : '<b>Conditions</b>'}${cond.map(c => `<p>${esc(c)}</p>`).join('')}</div>` : ''}
    ${!card && w.garmin ? `<div class="gm">On your watch: <b>${esc(w.garmin)}</b></div>` : ''}
    ${!card && (uniq.length || s.description) ? `<details class="dfull"><summary>Notes</summary>${uniq.length ? `<ul class="wn">${uniq.map(([k, n]) => `<li>${k ? `<b>${esc(k)}:</b> ` : ''}${esc(n)}</li>`).join('')}</ul>` : ''}${s.description ? `<div class="desc ddesc">${esc(s.description)}</div>` : ''}</details>` : ''}
  </div>`;
}
// ---------- coach review of a done session (session.review) ----------
const VERDICT = { on_target: ['On target', 'var(--green)'], harder: ['Harder than planned', 'var(--bike)'], easier: ['Easier than planned', 'var(--moved)'], partial: ['Partly done', 'var(--yellow)'], missed: ['Missed', 'var(--skipped)'] };
// How a done session went: the coach's words first, then what the numbers say. Until the coach has written, the numbers stand alone.
const factRows = L => `<ul class="fct">${L.map(f => `<li class="${f.ok ? 'y' : f.ok == null ? 'o' : 'n'}"><i aria-hidden="true">${f.ok ? '✓' : f.ok == null ? '·' : '!'}</i>${esc(f.text)}</li>`).join('')}</ul>`;
// The verdict and the score: the coach's, else worked out from the numbers (Plan.grade).
const gradeOf = s => s.grade || (VERDICT[s.review?.verdict] ? s.review : null);
function reviewView(s) {
  const r = s.review && typeof s.review === 'object' ? s.review : null, J = safeJudge(s), x = gradeOf(s) || r || J, rpe = s.actual?.rpe ?? s.rpe; if (!x) return '';
  const v = VERDICT[x.verdict], own = VERDICT[r?.verdict], jv = VERDICT[J?.verdict], off = own && jv && r.verdict !== J.verdict, pc = isNum(x.score) ? Math.max(4, Math.min(100, x.score * 10)) : 0;
  return `<section class="card rvc" style="--s:${v ? v[1] : 'var(--mute)'}"><div class="rvh"><span class="rvs" role="img" aria-label="${isNum(x.score) ? `${esc(x.score)} out of 10` : esc(v?.[0] || '')}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle class="p" cx="24" cy="24" r="21" pathLength="100" stroke-dasharray="${pc} 100"/></svg><b>${isNum(x.score) ? esc(x.score) : '·'}</b></span><div><b>${esc(r?.headline || v?.[0] || 'Done')}</b><small>${[r?.headline && v ? esc(v[0]) : '', r ? (v && !own ? 'by the numbers' : 'by the coach') : 'by the numbers, until the coach writes', isNum(rpe) ? `felt ${esc(rpe)}/10` : ''].filter(Boolean).join(', ').replace(/^b/, 'B')}</small></div></div>
    ${r?.summary ? `<p>${esc(r.summary)}</p>` : ''}${arr(r?.went_well).length || arr(r?.next_time).length ? `<ul class="fct">${arr(r.went_well).map(t => `<li class="y"><i aria-hidden="true">✓</i>${esc(t)}</li>`).join('')}${arr(r.next_time).map(t => `<li class="t"><i aria-hidden="true">→</i>${esc(t)}</li>`).join('')}</ul>` : ''}
    ${J?.facts.length ? `<div class="rvn">${r ? `<b>By the numbers${off ? `: ${jv[0].toLowerCase()}` : ''}</b>` : ''}${factRows(J.facts)}</div>` : ''}</section>`;
}
const safeJudge = s => { try { return Plan.judge(D, s); } catch (e) { console.error(e); return null; } };
// ---------- done workouts: per set / lap ----------
// actual.laps (from the coach, out of Garmin): one entry per lap or rep, optionally tied to a planned step.
const clock = t => { t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), ss = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`; };
function hrZone(sp, hr, date) {
  const zs = (sp === 'bike' ? Coach.zonesAt(D, 'bike', date).hr : null) || Coach.zonesAt(D, 'run', date).hr; if (!zs || !isNum(hr)) return null;
  for (let z = 5; z >= 1; z--) { const r = zs['z' + z]; if (Array.isArray(r) && hr >= r[0]) return z; } return 1;
}
// Turn a target like [165,172], 135 (max) or "4:30-4:35 /km" into [lo, hi] numbers.
function tRange(v) {
  if (Array.isArray(v) && v.length === 2 && v.some(isNum)) return [isNum(v[0]) ? v[0] : 0, isNum(v[1]) ? v[1] : Infinity]; // [null, 135] is a cap
  if (isNum(v)) return [0, v];
  const t = String(v || ''), p = [...t.matchAll(/(\d+):(\d\d)/g)].map(m => +m[1] * 60 + +m[2]);
  if (p.length) return [p[0], p[1] ?? p[0]];
  const n = [...t.matchAll(/\d{2,3}/g)].map(m => +m[0]); if (!n.length) return null;
  return /≤|<=|</.test(t) ? [0, n[0]] : [n[0], n[1] ?? n[0]];
}
// ✓ in range, ↑ / ↓ outside it (for pace, lower is faster, so the arrow says faster/slower).
function hit(v, rg, isPace) {
  if (!isNum(v) || !rg) return '';
  const tol = isPace ? 2 : 1;
  if (v >= rg[0] - tol && v <= rg[1] + tol) return '<i class="hk ok">✓</i>';
  const hi = v > rg[1];
  return `<i class="hk off">${isPace ? (hi ? 'slower' : 'faster') : hi ? 'above' : 'below'}</i>`;
}
// The laps of a done session: one line each, what was done over what was planned. A tap on a line opens the rest of its numbers.
function lapsBlock(s) {
  const all = arr(s.actual?.laps).filter(Boolean), L = all.length > 1 ? all.filter(l => !(lapSec(l) < 10)) : all; if (!L.length) return ''; // a lap of a few seconds is the stop button
  const sp = s.sport, W = stepsOf(s), test = Coach.isTest(s), side = st => ['warmup', 'cooldown', 'recovery'].includes(st?.kind), wordy = l => String(l.label || '').length > 28, isRest = l => ['rest', 'recovery'].includes(l.kind) || W[l.step - 1]?.kind === 'recovery' && !/^(km|lap)/i.test(l.label || '');
  const zcol = z => z ? ZCOL[z] : '#475569', ftp = Coach.zonesAt(D, 'bike', s.date).ftp;
  // The shape of it: width = time, height = average heart rate, colour = its zone. Watts are a white line.
  const hrv = L.map(l => l.avg_hr).filter(isNum), pws = L.map(l => l.avg_power).filter(isNum), tot = L.reduce((a, l) => a + (lapSec(l) || 60), 0), lo = hrv.length ? Math.min(...hrv) - 14 : 0, hi = hrv.length ? Math.max(...hrv) + 4 : 1, phi = pws.length ? Math.max(...pws) * 1.1 : 1, zs = [...new Set(L.map(l => hrZone(sp, l.avg_hr, s.date)).filter(Boolean))].sort();
  const graph = hrv.length && L.length > 1 ? `<div class="lpg" aria-hidden="true">${L.map(l => `<span style="flex:${lapSec(l) || 60}"><i style="height:${isNum(l.avg_hr) ? Math.max(8, (l.avg_hr - lo) / (hi - lo) * 100).toFixed(1) : 8}%;background:${zcol(hrZone(sp, l.avg_hr, s.date))}${isRest(l) ? ';opacity:.45' : ''}"></i>${isNum(l.avg_power) ? `<u style="bottom:${(l.avg_power / phi * 100).toFixed(1)}%"></u>` : ''}</span>`).join('')}</div><div class="lg">${zs.map(z => `<span><i style="background:${ZCOL[z]}"></i>Z${z}</span>`).join('')}${pws.length ? '<span><i style="background:#f8fafc"></i>Watts</span>' : ''}</div>` : '';
  // A note that the coach wrote on several laps is said once.
  const parts = l => String(l.note || '').split(/\s*;\s*/).filter(Boolean), cntN = {}; L.forEach(l => new Set(parts(l)).forEach(p => cntN[p] = (cntN[p] || 0) + 1));
  const common = Object.keys(cntN).filter(p => cntN[p] > 1), own = l => parts(l).filter(p => cntN[p] < 2).join('; ');
  // What was asked of a lap, as numbers to check against and as text to show.
  const plan = st => { if (!st) return {}; const z = stepZ(st), zf = zoneFill(sp, z, s.date), hr = st.hr_bpm ?? st.hr ?? zf.hr, pct = Array.isArray(st.pct_ftp) && isNum(ftp) ? st.pct_ftp.map(p => Math.round(p / 100 * ftp)) : null, pw = st.power_w ?? st.power ?? pct ?? zf.w, pc = sp === 'bike' ? null : st.pace ?? zf.pace, say = v => v == null || v === '' ? '' : String(Array.isArray(v) || isNum(v) ? rng(v, '') : dashes(v)).replace(/ ?(\/100 ?m|\/km|W|bpm)$/, '').trim();
    return { hr: [tRange(hr), say(hr)], pw: [tRange(pw), say(pw)], pc: [tRange(pc), say(pc)] }; };
  const COL = { bike: [['pw', 'Watts'], ['hr', 'Heart rate']], swim: [['pc', 'Pace /100 m'], ['hr', 'Heart rate']], run: [['pc', 'Pace /km'], ['hr', 'Heart rate']] }[sp] || [['hr', 'Heart rate'], ['reps', 'Reps']];
  const val = (l, k) => k === 'hr' ? l.avg_hr : k === 'pw' ? l.avg_power : k === 'reps' ? l.reps : lapPace(sp, l), cols = COL.filter(([k]) => L.some(l => isNum(val(l, k)))), R = L.map(l => { const st = isNum(l.step) ? W[l.step - 1] : null; return { l, st, rest: isRest(l), p: plan(st) }; }), main = R.filter(r => !r.rest);
  // The same target on every lap is said once, at the top.
  const same = Object.fromEntries(cols.map(([k]) => { const T = new Set(main.map(r => r.p[k]?.[1] || '')); return [k, main.length > 2 && T.size === 1 ? [...T][0] : null]; }));
  let n = 0, last = null; const grp = {};
  const rows = R.map(({ l, st, rest, p }) => {
    if (!rest) n++; const t = lapSec(l), km = lapKm(l), size = [t ? clock(t) : '', isNum(km) ? (sp === 'swim' ? `${Math.round(km * 1000)} m` : `${r1(km)} km`) : ''].filter(Boolean).join(' · ');
    if (rest) { const pr = last ? (isNum(last.rest_sec) ? clock(last.rest_sec) : last.rest || '') : ''; return `<li class="rst"><b>${esc(l.label || 'Rest')}</b><small>${[size, pr ? `plan ${esc(pr)}` : '', isNum(l.avg_hr) ? `HR ${l.avg_hr}` : ''].filter(Boolean).join(' · ')}</small></li>`; }
    if (st) last = st; const name = (wordy(l) ? '' : l.label) || (st ? st.label || WK_KIND[st.kind] || '' : Coach.lapName(l, n, L.length, sp) || `Lap ${n}`), ease = test && !side(st);
    const cell = ([k]) => { const v = val(l, k), rg = p[k]?.[0], mark = ease && k === 'pw' && v > (rg?.[1] ?? Infinity) || k === 'hr' && sp === 'swim' || side(st) && !(k === 'hr' && v > (rg?.[1] ?? Infinity) + 1) ? '' : hit(v, rg, k === 'pc'), txt = same[k] == null ? p[k]?.[1] : ''; return `<span><b>${!isNum(v) ? '—' : k === 'pc' ? mss(v) : Math.round(v)}</b>${mark || txt ? `<small>${mark}${mark && txt ? ' ' : ''}<span${/[a-z]/.test(txt) ? '' : ' class="nb"'}>${esc(txt || '')}</span></small>` : ''}</span>`; };
    if (st && isNum(l.step) && !side(st)) { const g = grp[l.step] ??= { st, n: 0, ok: 0, chk: 0, hr: [], v: [] }, ins = cols.filter(([k]) => !(k === 'hr' && sp === 'swim') && isNum(val(l, k)) && p[k]?.[0]).map(([k]) => /ok/.test(hit(val(l, k), p[k][0], k === 'pc'))); g.n++; if (isNum(l.avg_hr)) g.hr.push(l.avg_hr); const v = val(l, COL[0][0]); if (isNum(v)) g.v.push(v); if (ins.length) { g.chk++; if (ins.every(Boolean)) g.ok++; } }
    const pw = l.avg_power, more = [isNum(l.max_hr) ? `max HR ${l.max_hr}` : '', isNum(l.np) ? `NP ${l.np} W` : sp !== 'bike' && isNum(pw) ? `${Math.round(pw)} W` : '', isNum(l.cadence) ? `${Math.round(l.cadence)} ${sp === 'bike' ? 'rpm' : sp === 'swim' ? 'strokes/min' : 'spm'}` : '', isNum(l.strokes_per_length) ? `${r1(l.strokes_per_length)} strokes a length` : '', isNum(l.swolf) ? `SWOLF ${Math.round(l.swolf)}` : '',
      ...(sp === 'run' ? [['gct_ms', 'contact '], ['gct_balance_left_pct', 'left / right '], ['vertical_osc_cm', 'bounce '], ['stride_m', 'stride ']].filter(([k]) => isNum(l[k])).map(([k, w]) => w + DYN_F[k](l[k])) : [])].filter(Boolean).join(' · '), note = [wordy(l) ? l.label : '', own(l)].filter(Boolean).join('. ');
    const line = `<span class="ln"><b>${esc(name)}</b><small>${esc(size)}</small></span>${cols.map(cell).join('')}`, z = `style="--k:${zcol(hrZone(sp, l.avg_hr, s.date))}"`;
    return more || note ? `<li ${z}><details><summary>${line}</summary><p>${esc([more, note].filter(Boolean).join('. '))}</p></details></li>` : `<li ${z}><div class="lps">${line}</div></li>`;
  }).join('');
  const sum = Object.values(grp).filter(g => g.n > 1).map(g => { const a = g.v.length ? avg(g.v) : null; return `<p class="lpm">${g.chk && !test ? `<b class="${g.ok === g.chk ? 'up' : 'eq'}">${g.ok} of ${g.chk} on target.</b> ` : ''}On average ${[a != null ? (COL[0][0] === 'pc' ? `${mss(a)} ${sp === 'swim' ? 'per 100 m' : 'a km'}` : COL[0][0] === 'pw' ? `${Math.round(a)} W` : '') : '', g.hr.length && sp !== 'swim' ? `heart rate ${Math.round(avg(g.hr))}` : ''].filter(Boolean).join(', ')}${Object.values(grp).filter(x => x.n > 1).length > 1 ? ` (${esc(g.st.label || WK_KIND[g.st.kind] || 'set')})` : ''}.</p>`; }).join('');
  return h3(main.length > 1 ? 'Laps' : 'Lap') + graph + sum + (common.length ? `<p class="lpm">All laps: ${esc(common.filter(p => !common.some(q => q !== p && q.includes(p))).join('; '))}</p>` : '')
    + `<div class="lap" style="--n:${cols.length}"><div class="lph"><span></span>${cols.map(([k, w]) => `<span>${w}${same[k] ? `<small>plan ${esc(same[k])}</small>` : ''}</span>`).join('')}</div><ol>${rows}</ol></div>`;
}
// Result of a done session as symbol + score (never colour alone); other sessions keep their status word.
const VSYM = { on_target: '✓', harder: '▲', easier: '▼', partial: '<svg class="hc" viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="4.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5 .8a4.2 4.2 0 0 0 0 8.4z" fill="currentColor"/></svg>', missed: '✕' };
function resPill(s) {
  const r = gradeOf(s), v = s.status === 'done' && r && VERDICT[r.verdict];
  if (!v) return statusPill(s);
  const sc10 = isNum(r.score) ? `${r.score}/10` : '';
  return `<span class="pill rp" style="color:${v[1]}" role="img" aria-label="${esc(`${v[0]}${sc10 ? ', ' + sc10 : ''}`)}">${VSYM[r.verdict]}${sc10 ? ' ' + esc(sc10) : ''}</span>`;
}
// The end of a session row: "09:30 · 1:10" for what is ahead, the time and the result for what is done.
// A session's length as text. Strength has none: it is done or not done.
const isOff = s => s.status === 'skipped' || s.status === 'moved' || (!!s.now && !s.now.min); // not done, or not today
const lenTxt = s => isStrength(s) ? '' : s.now && !s.now.min ? { rest: 'rest', moves: 'not today' }[s.now.rest ? 'rest' : s.now.moves ? 'moves' : ''] || 'not logged' : hm(s.status === 'done' && isNum(s.actual?.min) ? s.actual.min : Coach.aheadMin(s)) ?? '';
// The planned time is what the week's hours are summed from. It stays with the time done: "0:33 / 0:40", in a list "0:33" over "of 0:40". Strength and extras are not in those hours.
const quotaTxt = s => !isStrength(s) && !isExtra(s) && s.planned_min > 0 ? hm(s.planned_min) ?? '' : '';
const doneOf = s => { const q = s.status === 'done' && isNum(s.actual?.min) ? quotaTxt(s) : ''; return q ? ` / ${q}` : ''; };
const rowEnd = s => { const len = lenTxt(s), dur = doneOf(s) ? `<b>${len}</b><small>of ${quotaTxt(s)}</small>` : len; return (s.status || 'planned') === 'planned' && s.start && s.date >= today() ? `<span class="mm"><b>${esc(s.start)}</b>${dur ? ' · ' + dur : ''}</span>` : `<span class="mm">${dur}</span>${resPill(s)}`; };
function driftBlock(s) {
  const d = driftOf(s); if (d == null) return '';
  const ok = d < DRIFT.good;
  return h3('Heart-rate drift') + `<p class="lpm"><b class="${ok ? 'up' : 'eq'}">${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}%, ${ok ? 'steady' : 'drifting'}.</b> ${ok ? `Under ${DRIFT.good}%: your endurance covered this length.` : `Over ${DRIFT.good}%: your heart worked harder for the same output late in the session.`} Measured from the laps, without the warm-up.</p>`;
}
// Garmin activity number: actual.garmin_id, else "Garmin 25354567719" in the coach's text.
function garminId(s) {
  if (s.status !== 'done') return null;
  const v = String(s.actual?.garmin_id ?? ''); if (/^\d{9,13}$/.test(v)) return v;
  return /\bGarmin (\d{10,12})\b/.exec(s.description || '')?.[1] || null;
}
// A hard session on a red morning: the easy one in its place, built like any other easy session.
function easyOf(s) {
  if (!s.now?.easy) return null; const e = Plan.make(D, s.sport === 'bike' ? 'easy_ride' : 'easy_run', { date: s.date, start: s.start, min: s.now.min, n: Coach.weekOfSes(D, s) });
  e.workout.garmin = null; return e;
}
// What today changes in its numbers: fewer minutes, or a lower heart rate.
const adjOf = s => { const x = Coach.advice(D, s, today()), hr = x?.a.hr && !x.said && Coach.answerOf(D, s)?.do !== 'plan' ? x.a.hr : null; return s.now || hr ? { ...s.now, hr } : null; };
// The planned workout, as today leaves it. What is not done today, or has an easy one in its place, folds away in the sheet. A card leaves it out.
function plannedView(s, card) {
  const n = s.now, e = easyOf(s), off = n && !n.min; if (card && off) return '';
  const v = card && e ? '' : wkView(s, card, e ? null : adjOf(s)), fold = v && !card ? `<details class="dfull"${ddKeep('pl_' + sesId(s).replace(/\W+/g, '_'))}><summary>The planned workout</summary>${v}</details>` : '';
  return e ? wkView(e, card) + fold : off ? fold : v;
}
// ---------- a session on the Today screen ----------
const { andList } = Notes;
const eyebrow = s => [s.start ? (s.end && s.status === 'done' && !isStrength(s) ? `${s.start}–${s.end}` : s.start) : '', isKey(s) ? 'Key session' : isQ(s) ? 'Quality' : isExtra(s) ? 'Extra' : '', lateOf(s) && !s.now ? 'not logged yet' : ''].filter(Boolean).join(' · ');
const cardTop = (s, right) => `<div class="htp"><div><small>${esc(eyebrow(s) || SPORT_WORD[s.sport] || '')}${right || ''}</small><b>${esc(titleOf(s))}</b></div>${spIc(s.sport, 1)}</div>`;
// What is ahead: the numbers to carry into it, its shape, and the steps. A session that is off today keeps only its name, the reason and the choice.
function heroCard(s) {
  const F = Coach.fuel(s), off = isOff(s);
  return `<article class="hero${off ? ' off' : ''}" style="--s:${sc(s.sport)}"${ddA('s:' + sesId(s))}>${cardTop(s, off ? '' : wxChip(s))}
    ${safe('adjust', () => adjustBox(s))}${safe('wet', () => wetLine(s))}${plannedView(s, true)}
    ${F?.big ? `<p class="fuel"><b>Fuel</b> ${esc(F.during)}</p>` : ''}${actions(s)}</article>`;
}
// What is done: what came out of it, and how it sits against the plan. The coach's words win; until they are there, the app compares.
function doneFigs(s) {
  const a = s.actual || {}, sp = s.sport, L = [], add = (v, l, o) => { if (v) L.push({ v, l, ...o }); }, p = speedOf(s), q = quotaTxt(s);
  const time = () => isStrength(s) ? add(isNum(a.min) ? String(Math.round(a.min)) : '', 'minutes') : add(isNum(a.min) ? hm(a.min) : '', q ? `of ${q} planned` : 'time'), dist = () => isNum(a.km) && add(sp === 'swim' ? Math.round(a.km * 1000).toLocaleString('en-US') : String(r1(a.km)), sp === 'swim' ? 'metres' : 'km');
  const pace = () => isNum(p) && add(sp === 'bike' ? String(r1(p)) : mss(p), sp === 'bike' ? 'km/h' : sp === 'swim' ? 'per 100 m' : 'min/km'), hr = () => isNum(a.avg_hr) && add(String(a.avg_hr), 'bpm'), pw = () => isNum(a.avg_power) && add(String(a.avg_power), 'watts'), load = () => isNum(a.load) && add(String(Math.round(a.load)), 'load');
  for (const f of sp === 'swim' ? [dist, pace, time, hr] : sp === 'bike' ? [time, pw, hr, dist, load] : sp === 'run' ? [time, dist, pace, hr] : [time, hr, dist, load]) f();
  return L.slice(0, 4);
}
const factList = s => { const J = Plan.judge(D, s); return J?.facts.length ? factRows(J.facts) : ''; };
function doneCard(s) {
  const hot = heatNote(s, wxFor(s)), F = doneFigs(s), h = s.review?.headline;
  return `<article class="hero did" style="--s:${sc(s.sport)}"${ddA('s:' + sesId(s))}>${cardTop(s, resPill(s))}
    ${F.length ? figBox(F) : '<p class="nd">No activity data yet.</p>'}${h ? `<p class="cue">${esc(h)}</p>` : safe('facts', () => factList(s))}${hot ? `<p class="hotl">${esc(hot)}</p>` : ''}${actions(s)}</article>`;
}

// ---------- screens ----------
// ---------- morning readiness ----------
// Four measures decide the colour: sleep, HRV, resting heart rate and bedtime. Garmin's Training Readiness is not used.
// The thresholds are in coach.js; a rule set in D.readiness_rules overrides them key by key.
const LV = { ok: ['✓', 'var(--green)', 'OK'], warn: ['!', 'var(--yellow)', 'Watch'], bad: ['✕', 'var(--red)', 'Flag'] };
// Where the measure sits between worst (left) and best (right), in the colour of its own level and not of the whole morning.
const scaleBar = (p, lv, bed) => p == null ? '' : `<i class="ub${bed ? ' two' : ''}" aria-hidden="true"><s style="left:${(p * 100).toFixed(1)}%;--q:${LV[lv][1]}"></s></i>`;
function vitals(m) {
  const C = Coach.checks(D, m), P = Coach.scalePos(D, m), { rhr14, bt } = C, hs = String(m.hrv_status || '').toLowerCase(), vs = (v, ref) => { const d = Math.round(v - ref); return d ? `${sgn1(d)} vs usual` : 'as usual'; };
  const T = [
    { l: 'Sleep', v: isNum(m.sleep_hours) ? hh(m.sleep_hours) : null, sub: isNum(m.sleep_score) ? `score ${m.sleep_score}` : '', lv: C.sleep, p: P.sleep, dd: 'm:sleep_hours' },
    { l: 'HRV', v: isNum(m.hrv_overnight_ms) ? String(m.hrv_overnight_ms) : null, sub: !isNum(m.hrv_overnight_ms) ? '' : m.hrv_status ? (C.hrv === 'ok' && /unbalanced/.test(hs) ? 'night normal' : hs) : 'ms', lv: C.hrv, p: P.hrv, dd: 'm:hrv_overnight_ms' },
    { l: 'Resting HR', v: isNum(m.rhr_bpm) ? String(m.rhr_bpm) : null, sub: isNum(rhr14) && isNum(m.rhr_bpm) ? vs(m.rhr_bpm, rhr14) : 'bpm', lv: C.rhr, p: P.rhr, dd: 'm:rhr_bpm' },
    { l: 'Bedtime', v: bt || null, sub: C.bed === 'warn' ? 'late' : bt ? 'in time' : '', lv: C.bed, p: P.bed, dd: 'sleep' }
  ];
  return `<div class="vit">${T.map(c => `<div${ddA(c.dd)}${c.lv === 'warn' || c.lv === 'bad' ? ` class="hit" style="--q:${LV[c.lv][1]}"` : ''} aria-label="${esc(`${c.l} ${c.v ?? 'no data'}${c.sub ? `, ${c.sub}` : ''}${c.lv ? `, ${LV[c.lv][2]}` : ''}`)}"><small>${c.lv === 'warn' || c.lv === 'bad' ? `<i>${LV[c.lv][0]}</i> ` : ''}${esc(c.l)}</small><b>${esc(c.v ?? '—')}</b>${scaleBar(c.p, c.lv, c.dd === 'sleep')}<span>${esc(c.sub)}</span></div>`).join('')}</div>`;
}
const FLAG_SYM = { green: '✓', yellow: '!', red: '✕' };
// Two weeks of mornings: height = score, colour = flag, and a sign under each one that was not green.
function mornings() {
  const t = today(), by = Object.fromEntries(D.daily.map(x => [x.date, x])), n = { green: 0, yellow: 0, red: 0 }, ds = []; for (let i = 13; i >= 0; i--) ds.push(ymd(addD(pd(t), -i)));
  const flag = d => FLAGS.includes(by[d]?.readiness_flag) ? by[d].readiness_flag : null; ds.forEach(d => { const f = flag(d); if (f) n[f]++; });
  if (!n.green && !n.yellow && !n.red) return '';
  return `<div class="mor"><div class="moh"><span>Last 14 mornings</span><span>${FLAGS.filter(f => n[f]).map(f => `${n[f]} ${f}`).join(' · ')}</span></div>
    <div class="mob">${ds.map(d => { const f = flag(d), v = isNum(by[d]?.readiness_score) ? by[d].readiness_score : { green: 85, yellow: 62, red: 30 }[f]; return `<span${ddA('day:' + d)}${d === t ? ' class="now"' : ''} aria-label="${esc(`${fd(d)}: ${f ? `${f}${isNum(by[d].readiness_score) ? `, ${Math.round(by[d].readiness_score)}` : ''}` : 'no data'}`)}"><em><i class="${f ? 'f-' + f : 'f-none'}" style="height:${f ? Math.max(12, v) : 6}%"></i></em><small>${f && f !== 'green' ? FLAG_SYM[f] : pd(d).getDate()}</small></span>`; }).join('')}</div></div>`;
}
// ---------- shared bits ----------
// One broken card must not take the whole screen with it.
const safe = (name, fn) => { try { return fn() || ''; } catch (e) { console.error(name, e); return '<div class="card nsub2">This card could not be shown. The rest of the screen still works.</div>'; } };
const keep = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
// "Run threshold 3x8 (quality)" -> "Run threshold 3x8": the star already says it is a key session.
// "Long run 80" with 80 planned minutes -> "Long run": the time is always written beside it.
const titleOf = Notes.title;
// A session's title with its sport's icon in front (HTML, already escaped).
const icoTitle = s => `${spIc(s.sport, 1)}${esc(titleOf(s))}`;
const star = s => isKey(s) ? '&nbsp;<i class="ks" role="img" aria-label="Key session">★</i>' : '';
const sword = s => ({ run: 'run', bike: 'ride', swim: 'swim', rings: 'strength session', hike: 'hike', climb: 'climbing session', mobility: 'mobility session' }[s.sport] || 'session');
const statusPill = s => s.status === 'planned' || !s.status ? '' : `<span class="pill s-${STATUS.includes(s.status) ? s.status : 'planned'}">${esc(cap1(s.status))}</span>`;
const keyPill = s => isKey(s) ? '<span class="pill q">★ Key session</span>' : isQ(s) ? '<span class="pill q">Quality</span>' : '';

// ---------- today against this morning ----------
// The coach's own change for the day comes first. Without one, the plan's rules for a yellow or red morning are shown (coach.js).
// Your answer stays on this phone, for today only. ids: as planned. less: the advice itself. rest: not today, with the reason once you gave one.
const ownRead = () => { const a = keep.get('im_own'), on = a?.day === today() ? a : {}; return { ids: arr(on.ids), less: arr(on.less), rest: on.rest && typeof on.rest === 'object' && !Array.isArray(on.rest) ? on.rest : {} }; };
const answers = () => { const a = ownRead(); return Object.fromEntries([...a.ids.map(id => [id, { do: 'plan' }]), ...a.less.map(id => [id, { do: 'less' }]), ...Object.entries(a.rest).map(([id, why]) => [id, { do: 'rest', why: String(why || '') }])]); };
// It goes into everything that counts the session, so all of it is worked out again: the food, the week and the next one.
function ownSet(id, to, why) {
  const a = ownRead(); a.ids = a.ids.filter(x => x !== id); a.less = a.less.filter(x => x !== id); delete a.rest[id];
  if (to === 'plan') a.ids.push(id); else if (to === 'less') a.less.push(id); else if (to === 'rest') a.rest[id] = why || '';
  keep.set('im_own', a.ids.length || a.less.length || Object.keys(a.rest).length ? { day: today(), ...a } : null); again();
}
// A choice on the card fills in the message to the coach as well. What you answer there comes back the same way (tellClick).
function ownPick(id, to) {
  const k = 's:' + id, s = findSes(id), f = tellState(k); if (!s) return;
  if (to === 'rest') tellSave(k, { ...f, done: 'Skipped', why: f.why || (Coach.advice(D, s, today()) ? 'Tired' : null) }); else if (f.done === 'Skipped') tellSave(k, { ...f, done: null, why: null });
  ownSet(id, to, to === 'rest' ? f.why : '');
}
// The day of this week that our rules give a session that can't be done today, or null when none fits.
function moveTo(s) { const n = Coach.weekOfSes(D, s), R = n == null ? null : Plan.reflow(D, n, today(), [...offIn(n), today()], x => x === s); return R?.moves.find(m => m.s === s)?.to || null; }
// What each choice makes of next week. It is said only when it makes a difference.
function nextSay(s, O, on) {
  const of = v => Coach.ifToday(D, s, today(), v ? { do: v, why: v === 'rest' ? ownRead().rest[sesId(s)] || '' : '' } : null), key = K => !K || K.recovery ? '' : `${K.hold} ${K.sports}`;
  const K = of(on); if (!key(K) || new Set(O.map(([v]) => key(of(v)))).size < 2) return '';
  return `Next week: ${K.hold || K.all ? 'every sport repeats this week' : K.sports.length ? `${andList(K.sports.map(k => `the ${{ bike: 'ride' }[k] || k}`))} ${K.sports.length > 1 ? 'repeat' : 'repeats'}, the rest goes up` : 'everything goes up as planned'}.`;
}
// The advice for a session of today, and the choice it leaves you. Without advice there is a box only when the session is off: you said so, or nothing was logged.
function adjustBox(s) {
  const x = Coach.advice(D, s, today()), a = x?.a, n = s.now, to = Coach.answerOf(D, s)?.do; if (!x && !n) return '';
  const red = a?.flag === 'red', str = isStrength(s), cut = !!a && (!!a.easy || (isNum(a.min) && isNum(a.was) && a.min < a.was)), asIs = !n && (to === 'plan' || x.said);
  const O = x?.said && !n ? [] : a?.skip ? [['less', 'Not today'], ['plan', 'As planned']] : cut ? [['rest', 'Rest'], ['less', `${a.min} min`], ['plan', 'As planned']]
    : red || n ? [['rest', red ? 'Rest' : 'Not today'], ['plan', n?.late ? 'Still to come' : str && a ? 'Keep it light' : 'As planned']] : [];
  const on = n?.late ? '' : a?.skip && n ? 'less' : n?.rest ? 'rest' : cut && !asIs ? 'less' : 'plan', day = n?.moves ? moveTo(s) : null, hard = kindOf(s) === 'test' ? 'A test needs a green morning' : 'Hard work waits for a green morning';
  if (asIs && !a.skip && !cut && !(red && to)) return '';
  const [head, why] = n?.late ? ['Nothing logged today', `It was planned for ${s.start}. The watch synced at ${D.feed.sync.slice(11, 16)} without it, so the food, the week and the next one count without it.`]
    : n?.rest ? [`${a ? 'Rest today' : 'Not today'}: your choice`, 'Nothing to make up. The food and the week already count it.']
    : asIs ? ['As planned: your choice', `${red ? 'This is a red morning, so rest is still the safer option.' : 'This is a yellow morning.'} Stop on pain, and cut it short if your heart rate climbs at the same pace.`]
    : n?.moves ? [day ? `Not today. Better on ${fd(day, { weekday: 'long' })}` : 'Not today', day ? `${hard}.${a.reps ? ` If ${fd(day, { weekday: 'long' })} is not green either, do ${a.reps}.` : ' Nothing is lost: it only waits.'}` : `${hard}, and no other day this week fits our rules. ${a.reps ? `Do ${a.reps} today, or leave it out. Nothing to make up.` : 'It waits for next week.'}`]
    : [a.head, a.why + (a.twice ? ' Second red morning in a row: rest is the better choice.' : '')];
  const next = O.length ? nextSay(s, O, on) : '', id = esc(sesId(s));
  return `<div class="adj" style="--fc:var(--${!a || asIs || n?.late ? 'ink2' : a.flag})"><b>${esc(head)}</b><p>${esc(why)}</p>${O.length ? `<div class="sg" role="group" aria-label="Your choice for today">${O.map(([v, l]) => `<button data-own="${v}:${id}" aria-pressed="${v === on}">${esc(l)}</button>`).join('')}</div>` : ''}${next ? `<small>${esc(next)}</small>` : ''}</div>`;
}
function actions(s) {
  if (s.date !== today() || s.review || !['planned', 'done'].includes(s.status || 'planned')) return '';
  const id = sesId(s), mv = !!s.now?.moves, told = toldAt(mv ? 'move:' + id : id);
  return `<div class="acts"><button class="btn ghost" data-dd="${esc(`tell:${mv ? 'move' : 's'}:${id}`)}">${told ? `✓ Coach told ${esc(told)}` : mv && (kindOf(s) === 'test' || moveTo(s)) ? 'Ask the coach to move it' : 'Tell the coach'}</button></div>`;
}
// Today's training: what is ahead, what is done, or a rest day that still says something useful.
function todayTraining(sess, m) {
  const off = sess.filter(s => ['skipped', 'moved'].includes(s.status)), live = sess.filter(s => !off.includes(s)), n = live.filter(s => s.status === 'done').length;
  // The coach's change for the day, unless the line of a skipped session already says it.
  const chg = m.plan_change && !(off.length && /skip|cancel|moved/i.test(m.plan_change)) ? `<p class="chg"><b>The coach changed today.</b> ${esc(m.plan_change)}</p>` : '';
  const row = s => `<div class="skr"${ddA('s:' + sesId(s))}>${spIc(s.sport, 1)}<b>${esc(titleOf(s))}</b><span>${esc([cap1(s.status), s.note].filter(Boolean).join(' · '))}</span></div>`;
  // Until the coach writes this week, the app's own week is the plan, and it says so.
  const dr = D.drafts?.[curWeekNo()], byApp = dr && (!live.length || live.some(s => s.draft)) ? `<p class="chg"><b>${dr.have.length ? 'Filled in by the app.' : 'The app’s draft.'}</b> The coach has ${dr.have.length ? 'written only part of this week' : 'not written this week yet'}.</p>` : '';
  if (!live.length) return `<h2>Training</h2><section class="card rest">${ico(LEAF, 'var(--green)', 30)}<div><b>Rest day</b><p>${esc(restTip())}</p>${byApp}${chg}</div>${off.map(row).join('')}</section>`;
  return `<h2>Training${live.length > 1 ? ` <span class="h2s">${n} of ${live.length} done</span>` : ''}</h2>${byApp}${chg}${live.map(s => s.status === 'done' ? doneCard(s) : heroCard(s)).join('')}${off.length ? `<section class="card sks">${off.map(row).join('')}</section>` : ''}`;
}
const LEAF = '<path d="M5 20C4 11 9 4.5 20 4c.5 11-6 16-13 14.5M5 20c1.5-5 4.5-8 9-10"/>';
// ---------- today's read ----------
// Articles live in reads.js. What was read and what was offered stays on this phone.
const READS = arr(window.IRONMAN_READS), readLog = () => { const x = keep.get('im_reads'); return { read: x?.read || {}, shown: x?.shown || {} }; };
const readMin = a => Math.max(1, Math.round([...a.p, a.r, a.k, a.d].join(' ').split(/\s+/).length / 130)); // an easy pace for a second language
function readWhy(w) {
  if (!w) return 'Something new for today.';
  if (w.tag === 'coach') return 'Picked for you by the coach.';
  if (w.tag === 'flag') return `For a ${w.flag} morning.`;
  if (w.tag === 'recovery') return 'It’s a recovery week.';
  if (w.tag === 'rest') return 'Good for a rest day.';
  return w.s ? `Goes with today’s ${titleOf(w.s)}.` : '';
}
function readRow() {
  const t = today(), h = readLog(), x = Coach.pickRead(D, t, READS, h); if (!x) return '';
  if (h.shown[t] !== x.a.id) { h.shown[t] = x.a.id; keep.set('im_reads', h); }
  return `<div class="lrow2"${ddA('read:' + x.a.id)}>${ico(BOOK, RCAT[x.a.cat] || 'var(--tint)', 24)}<div><b>${esc(x.a.t)}</b><small>${esc(readWhy(x.why).replace(/\.$/, ''))} · ${readMin(x.a)} min read</small></div><em>${h.read[x.a.id] ? '<span class="rdk">✓ Read</span>' : '›'}</em></div>`;
}
const BOOK = '<path d="M12 6c-2-1.6-5-2-8-2v14c3 0 6 .4 8 2 2-1.6 5-2 8-2V4c-3 0-6 .4-8 2zM12 6v14"/>';
const RCAT = { Running: 'var(--run)', Cycling: 'var(--bike)', Swimming: 'var(--swim)', Strength: 'var(--rings)', Recovery: '#a5b4fc', Fuel: 'var(--yellow)', Mind: 'var(--green)' };
function ddRead(id) {
  const a = READS.find(x => x.id === id); if (!a) return '<div class="empty">This article is not in the library.</div>';
  const h = readLog();
  return ddH(esc(a.t), `${esc(a.cat)} · ${readMin(a)} min read`, RCAT[a.cat]) + `<div class="art">${a.p.map(x => `<p>${esc(x)}</p>`).join('')}
    <h3>What the research found</h3><p>${esc(a.r)}</p><h3>Keep in mind</h3><p>${esc(a.k)}</p>
    <div class="adj" style="--fc:var(--tint)"><b>Try it</b><p>${esc(a.d)}</p></div>
    <h3>${a.src.length > 1 ? 'Sources' : 'Source'}</h3>${a.src.map(([who, y, j, pm]) => `<a class="src" href="https://pubmed.ncbi.nlm.nih.gov/${esc(pm)}/" target="_blank" rel="noopener noreferrer">${esc(who)} (${esc(y)}), ${esc(j)} ↗</a>`).join('')}
    <p class="sub">General knowledge, not a change to your plan. The coach decides what you train.</p></div>
    <div class="acts"><button class="btn ghost" data-rdone="${esc(a.id)}">${h.read[a.id] ? '✓ Read · mark as unread' : 'Mark as read'}</button>${route() === 'reads' ? '' : '<button class="btn ghost" data-go="reads">All reads</button>'}</div>`;
}
function readSet(id, on) { const h = readLog(); if (!!h.read[id] === on || !READS.some(a => a.id === id)) return; if (on) h.read[id] = today(); else delete h.read[id]; keep.set('im_reads', h); }
// What you opened sits in the history with its date. The rest waits under its topic, also when it was already shown.
function scrReads() {
  const h = readLog(), t = today(), on = h.read, seen = Coach.readShown(h, t), day = d => d === t ? 'Today' : esc(fd(d, { weekday: 'short', day: 'numeric', month: 'short' }));
  const past = READS.filter(a => on[a.id]).sort((a, b) => on[b.id].localeCompare(on[a.id])), left = READS.filter(a => !on[a.id]);
  const row = (a, sub) => `<div class="lrow2"${ddA('read:' + a.id)}>${ico(BOOK, RCAT[a.cat], 22)}<div><b>${esc(a.t)}</b>${sub ? `<small>${sub}</small>` : ''}</div><em>${on[a.id] ? '<span class="rdk">✓ Read</span>' : '›'}</em></div>`;
  const old = a => row(a, `${day(on[a.id])} · ${esc(a.cat)}`);
  return `<p style="margin:0"><a class="sub back" href="#today">‹ Today</a></p><h1>Reads</h1><p class="h1s">${past.length ? `${past.length} read · ${left.length} still to read` : `${READS.length} short articles, each built on a published study`}</p>
  ${past.length ? `<h2>History</h2><div class="lgrp">${past.slice(0, 5).map(old).join('')}</div>${past.length > 5 ? `<details class="dfull"${ddKeep('reads')}><summary>${past.length - 5} earlier</summary><div class="lgrp">${past.slice(5).map(old).join('')}</div></details>` : ''}` : ''}
  ${Object.keys(RCAT).map(c => { const L = left.filter(a => a.cat === c); return L.length ? `<h2>${esc(c)}</h2><div class="lgrp">${L.map(a => row(a, seen[a.id] ? seen[a.id] === t ? 'Today’s read' : `Shown ${day(seen[a.id])}` : '')).join('')}</div>` : ''; }).join('')}`;
}
// One line for a rest day, from what comes next.
function restTip() {
  const t = today(), tm = ymd(addD(pd(t), 1)), nx = D.sessions.find(s => s.date === tm && s.status === 'planned' && isKey(s));
  if (nx) return `Rest is part of the plan. ${titleOf(nx)} is tomorrow: eat enough carbs today and go to bed on time.`;
  return 'Rest is part of the plan: this is when your body gets stronger. An easy walk or some stretching is fine.';
}
// The next sessions. The first one says what to aim for; the rest are one line each.
function nextCard() {
  const t = today(), n = curWeekNo(), A = D.sessions.filter(x => x.date > t && x.status === 'planned' && x.date <= ymd(addD(pd(t), 7))).slice(0, 3), nx = D.weeks.find(w => w.week === n + 1);
  const note = s => { const L = Coach.longestBefore(D, s), only = Coach.condFor(s.workout?.conditions, 'yellow').find(c => c.only); return [L && ['long', 'easy'].includes(kindOf(s)) && s.planned_min > L.actual.min + 1 ? `Your longest ${sword(s)} in 8 weeks. The last one was ${Math.round(L.actual.min)} min.` : '', only ? `${only.text}.` : ''].filter(Boolean).join(' '); };
  const row = (s, i) => { const d = pd(s.date), q = i ? '' : note(s); return `<div class="nxr"${ddA('s:' + sesId(s))}><time>${esc(fd(s.date, { weekday: 'short' }))}<b>${d.getDate()}</b></time>${spIc(s.sport, 1)}<div><b>${esc(titleOf(s))}${star(s)}${s.draft ? '<span class="dtg">Draft</span>' : ''}</b><small>${esc([aimOf(s), wetFor(s)?.rain ? 'rain likely' : ''].filter(Boolean).join(' · '))}</small></div><em>${[s.start, lenTxt(s) || (s.planned_min ? `${s.planned_min} min` : '')].filter(Boolean).map((x, k) => k ? `<small>${esc(x)}</small>` : esc(x)).join('')}</em>${q ? `<small class="nxq">${esc(q)}</small>` : ''}</div>`; };
  // Near the end of a week, the coach may not have written the next one yet. The app's draft is there to look at.
  const gap = nx && nx.start <= ymd(addD(pd(t), 3)) && D.drafts?.[n + 1] && !D.drafts[n + 1].have.length ? `<button class="nxr dr" data-goweek="${n + 1}"><time>Week<b>${n + 1}</b></time>${ico(DRAFT, 'var(--tint)', 24)}<div><b>Not written yet</b><small>The app’s draft is ready</small></div><em>›</em></button>` : '';
  return A.length || gap ? `<div class="nxc">${A.map(row).join('')}${gap}</div>` : '';
}
const DRAFT = '<path d="M14.5 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M9 13l.5-2.5L18 2l2 2-8.5 8.5z"/>';
// From late afternoon until 04:00, under the ring: when to be in bed, worked back from tomorrow's first session.
function tonightSay() {
  const now = new Date(), h = now.getHours(); if (!nightOn(h)) return null; const T = Coach.tonight(D, now);
  if (T.early) return ['Early night.', `${esc(T.early.replace(/^early night\s*[:,.]?\s*/i, '').replace(/^./, c => c.toUpperCase()))} Go to bed as early as you can.`];
  const nowM = h * 60 + now.getMinutes() + (h < 12 ? 1440 : 0), bedM = Coach.bedMin(T.bed), wakeM = Coach.toMin(T.wake) + 1440, up = `up at ${esc(T.wake)} ${T.tied ? `for your ${esc(T.first.start)} ${esc(sword(T.first))}` : 'as usual'}`;
  if (nowM > bedM + 10) return ['Sleep now', `and you still get ${hm(wakeM - nowM)}: ${up}.`, `${cap1(up)}.`];
  return [`In bed by ${esc(T.bed)}`, `for ${T.hours >= 7.9 ? '8 hours' : hm(T.hours * 60)}: ${up}.${T.usual && T.usual.mid > bedM + 15 ? ` Lately it was ${esc(T.usual.text)}.` : ''}`];
}
const MOON = '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>';
// The week at a glance, on top of Today: a full circle is done, a ring is planned, a cross is skipped. The line under it opens the week.
function weekHead() {
  const n = curWeekNo(), [a] = weekRange(n); if (!a) return '';
  const T = Coach.weekTotals(D, n), t = today(), pc = T.ref ? Math.min(100, T.done / T.ref * 100) : 0;
  return `<section class="wkh"><div class="wkd">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = ymd(addD(pd(a), i)), L = T.ss.filter(s => s.date === d), say = L.map(s => `${titleOf(s)} ${s.now && isOff(s) ? 'not today' : s.status || 'planned'}`).join(', ') || 'rest';
    return `<span${d === t ? ' class="now"' : ''}${ddA('day:' + d)} aria-label="${esc(`${fd(d)}: ${say}`)}"><small>${esc(fd(d, { weekday: 'narrow' }))}</small><b>${pd(d).getDate()}</b>${L.slice(0, 3).map(s => `<i class="${s.status === 'done' ? 'y' : isOff(s) ? 'x' : 'p'}" style="--s:${sc(s.sport)}">${spIc(s.sport)}</i>`).join('') || '<i class="o"></i>'}</span>`; }).join('')}</div>
    ${T.ref ? `<button class="wkp"${ddA('wk:' + n).replace(' role="button" tabindex="0"', '')} aria-label="Week ${n}: ${esc(hrs(T.done))} of ${esc(hrs(T.ref))} done"><span>Week ${n}${T.w?.recovery_week ? ' · recovery' : ''}</span><span class="meter"><i style="width:${pc.toFixed(1)}%"></i></span><span><b>${esc(hrs(T.done))}</b> of ${esc(hrs(T.ref))}</span></button>` : ''}</section>`;
}
// "5:02 of 8:30 planned · 59%" with its bar: one way to show a week's progress, used on every screen.
const extraWords = ss => Coach.EXTRA.filter(k => ss.some(s => s.sport === k && extraMin(s))).map(k => SPORT_WORD[k].toLowerCase()).join(', ');
// The last rows of Today: something to read, what waits for the coach, the next tests, and how fresh you are.
function todayList() {
  const rows = [safe('feed', feedRow), safe('last', lastWeekRow), safe('read', readRow), safe('test', testsRow), safe('form', formRow)].filter(Boolean);
  return rows.length ? `<h2>Good to know</h2><div class="lgrp">${rows.join('')}</div>` : '';
}
function formRow() {
  const m = formModel(); if (!m.days.length || !m.state) return '';
  const S = FSTATE[m.state], warn = isNum(m.ramp) && m.ramp > FORM.rampWarn, t = today(), gap = D.sessions.filter(s => s.status === 'planned' && !isExtra(s) && s.date < t && s.date >= ymd(addD(pd(t), -5))).length;
  return `<div class="lrow2"${ddA('fit')} aria-label="${esc(formAria(m))}">${ico(S.ico, S.c, 24)}<div><b>Form: ${S.w.toLowerCase()}</b><small>${gap ? `${plural(gap, 'session')} not logged yet, so this may be off` : warn ? 'Load is rising fast. Plan an easy day.' : formTip(m)}</small></div><em>›</em></div>`;
}
// The nearest tests that are not done yet, when their week starts within two weeks (or has already passed).
const TEST_NAME = { CSS: 'Swim threshold pace', FTP: 'Bike threshold power', LTHR: 'Run threshold heart rate' };
// The planned session that holds a test, if the coach has already put it in the calendar.
const testSes = ty => D.sessions.find(s => s.status === 'planned' && s.date >= today() && new RegExp(`\\b${ty}\\b.*test|test.*\\b${ty}\\b`, 'i').test(s.title || ''));
function testsRow() {
  const T = arr(D.tests).filter(x => x && !x.done && isNum(x.week)); if (!T.length) return '';
  const cur = curWeekNo(), wk = Math.min(...T.map(x => x.week)), [a, b] = weekRange(wk), t = today(), L = T.filter(x => x.week === wk && testSes(x.test)?.date !== t);
  if (!a || a > ymd(addD(pd(t), 14)) || !L.length) return '';
  const set = L.filter(x => testSes(x.test)), when = set.length ? set.map(x => `${x.test} on ${fd(testSes(x.test).date)}`).join(', ') : wk < cur ? `Due in week ${wk}` : wk === cur ? 'This week' : `${fd(a, { day: 'numeric', month: 'short' })} to ${fd(b, { day: 'numeric', month: 'short' })}`;
  return `<a class="lrow2" href="#tests">${ico(FLAG, 'var(--yellow)', 24)}<div><b>${esc(andList(L.map(x => x.test)))} ${L.length > 1 ? 'tests' : 'test'}</b><small>${esc(when)}, only on a green morning</small></div><em>›</em></a>`;
}
const FLAG = '<path d="M5 21V4M5 4c5-2.5 8 2.5 14 0v10c-6 2.5-9-2.5-14 0"/>';
// What only the coach can put right: what is missing or wrong in the entries, and this week and next against the plan's rules.
function waiting() {
  const t = today(), n = curWeekNo(), seen = new Set();
  // A row of the Sheet that is cut off or not valid is invisible to everybody, so it comes first.
  const one = text => ({ id: null, text }), sheet = [
    ...(LOADERR ? [one(`The app can't read the Sheet (${LOADERR}). Check that the json cells you changed last are valid JSON, also the one in meta`)] : []),
    ...arr(D.feed?.broken).map(b => one(`Row ${b.row} of the ${b.tab} tab can't be read (${b.why}). The app does not see it`)), ...LOST.map(one), ...arr(D.lost).map(one),
    ...(metaLen > 43000 ? [one(`The meta cell has ${metaLen.toLocaleString('en-US')} characters and can hold 50,000. Move coach_log entries older than four weeks to a new tab, log_archive`)] : [])];
  return [...sheet, ...Coach.dataCheck(D, t, nowMin()), ...[n, n + 1].flatMap(k => Plan.audit(D, k, t))].filter(x => !seen.has(x.text) && seen.add(x.text));
}
function waitRow() {
  const n = SRC === 'sample' ? 0 : waiting().length; if (!n) return '';
  const quiet = heard && heard < ymd(addD(pd(today()), -1)); // nothing at all about yesterday or today
  return `<a class="lrow2" href="#log">${ico(CLOCK, 'var(--yellow)', 24)}<div><b>${quiet ? `No word from the coach since ${esc(heard > ymd(addD(pd(today()), -7)) ? fd(heard, { weekday: 'long' }) : dayTxt(heard))}` : `${plural(n, 'thing')} ${n === 1 ? 'waits' : 'wait'} for the coach`}</b><small>${quiet ? 'The plan goes on. Tap to ask what is missing' : 'Nothing for you to do'}</small></div><em>›</em></a>`;
}
const CLOCK = '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>';

// When the coach's colour is milder than the rules allow, or not there yet, the app shows the rules' colour and says so.
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const ruleWhy = x => 'flag_said' in x ? Coach.ruleFlag(D, x) : null;
const ruleTxt = (x, r) => `By the plan’s rules this morning is ${r.flag}${r.why.length ? `: ${r.why.join(' and ')}` : ''}.`;
// The morning in one plain sentence, written from the numbers. The coach's own words fold away under the card.
function readySay(m, fl) {
  const ru = ruleWhy(m); if (ru) return ruleTxt(m, ru) + (m.flag_said ? ` The coach wrote ${m.flag_said}.` : '');
  const r = Coach.ruleFlag(D, m), W = arr(r?.why), rank = f => FLAGS.indexOf(f), why = m.readiness_reason || '';
  if (!r || fl === 'none') return why || 'The coach sets it after the morning check-in.';
  if (rank(fl) > rank(r.flag)) return why && why.length <= 140 ? why : 'The coach was more careful than the rules today.';
  return !W.length ? 'Sleep, heart rate and HRV are all normal.' : fl === 'green' ? `${W.length > 1 ? 'Small signs' : 'One small sign'}: ${andList(W)}. The rest is normal.` : `${cap1(andList(W))}.`;
}
// ---------- the day as a ring ----------
// 24 hours with noon on top, so the night is the lower half. Full is done, an outline is still ahead, as in the week strip.
// Until 16:00 it holds last night's sleep, from then on the night ahead. The ticks are the part of the day that has passed, in the colour of the morning.
const DIAL = { c: 150, r: 129, w: 24 }, CAP = DIAL.w / 2 / (2 * Math.PI * DIAL.r) * 1440, HEAD = { green: 'Ready to train', yellow: 'Train with care', red: 'Recover today', none: 'Not assessed yet' };
const dialAt = (m, r) => { const a = (m / 1440 * 360 + 180) * Math.PI / 180; return [DIAL.c + r * Math.sin(a), DIAL.c - r * Math.cos(a)].map(v => +v.toFixed(1)); };
const dialArc = (a, b) => b - a < .5 ? `M${dialAt((a + b) / 2, DIAL.r)}h.01` : `M${dialAt(a, DIAL.r)}A${DIAL.r} ${DIAL.r} 0 ${b - a > 720 ? 1 : 0} 1 ${dialAt(b, DIAL.r)}`;
const nightOn = (h = new Date().getHours()) => h < 4 || h >= 16; // when the coming night is what matters
const nb = s => s.replace(/(\d) (?=(?:h|hours|min|bpm|ms)\b)/g, '$1\u00a0'); // a number keeps its unit on the same line
const gotNight = x => Coach.hasMorning(x) && (FLAGS.includes(x.readiness_flag) || ['sleep_hours', 'hrv_overnight_ms', 'rhr_bpm'].some(k => isNum(x[k]))); // Garmin sends steps and calories of a new day before its night
function dayDial(date) {
  const live = date === today(), now = live ? nowMin() : 1440, x = D.daily.find(d => d.date === date && gotNight(d)), m = x || {}, fl = FLAGS.includes(m.readiness_flag) ? m.readiness_flag : 'none', v = isNum(m.readiness_score) ? Math.round(m.readiness_score) : null;
  const T = live && nightOn() ? Coach.tonight(D, new Date()) : null, bed = Coach.toMin(T ? T.bed : m.bedtime), up = Coach.toMin(T ? T.wake : m.wake_time), night = bed == null || up == null ? null : { a: bed > up ? bed - 1440 : bed, b: up };
  const left = T && !x && now < 240 && bed != null && up > now ? up - Math.max(now, night.a) : 0; // after midnight, still up: the sleep that is left
  // Each session where it was or will be. A short one is a circle of 43 minutes, and a pill never covers the one before it.
  const S = D.sessions.filter(s => s.date === date && !isOff(s) && Coach.toMin(s.start) != null).map(s => {
    const did = s.status === 'done', a = Coach.toMin(s.start), e = did && !isStrength(s) ? Coach.toMin(s.end) : null, n = (e != null ? e - a : did ? Coach.sesMin(s) : Coach.aheadMin(s)) || s.planned_min || 30, long = Math.max(n, 2 * CAP), mid = a + n / 2;
    return { s, did, a: mid - long / 2, b: mid + long / 2 };
  }).sort((p, q) => p.a - q.a);
  S.reduce((wall, p) => { const d = wall + 6 - p.a; if (d > 0 && p.b > wall) { p.a += d; p.b += d; } return Math.max(wall, p.b); }, night && !T ? night.b : -1e4);
  const at = (q, size, inner) => { const [cx, cy] = dialAt(q, DIAL.r); return `<svg x="${cx - size / 2}" y="${cy - size / 2}" width="${size}" height="${size}" viewBox="0 0 24 24">${inner}</svg>`; };
  const pill = (a, b, did, c, icon, dd, say) => { const d = dialArc(a + CAP, Math.max(a + CAP, b - CAP)); return `<g class="pl${did ? '' : ' p'}${c ? '' : ' nt'}"${c ? ` style="--s:${c}"` : ''}${ddA(dd)} aria-label="${esc(say)}"><path class="h" d="${d}"/><path class="u" d="${d}"/><path class="o" d="${d}"/>${did ? '' : `<path class="f" d="${d}"/>`}${icon}</g>`; };
  const ticks = on => Array.from({ length: 72 }, (_, i) => i * 20).filter(q => (q <= now) === on).map(q => `M${dialAt(q, 104)}L${dialAt(q, 110)}`).join('');
  const say = [`Readiness ${v ?? ''} ${fl === 'none' ? 'not set' : fl}`, night ? (T ? `in bed by ${T.bed}, up at ${T.wake}` : `slept ${m.bedtime} to ${m.wake_time}`) : '', ...S.map(({ s, did }) => `${s.start} ${titleOf(s)} ${did ? 'done' : 'planned'}`), live ? `now ${Math.floor(now / 60)}:${String(now % 60).padStart(2, '0')}` : ''].filter(Boolean).join(', ');
  return `<div class="dl"${live ? ` data-now="${now}"` : ''}><svg viewBox="0 0 300 300" role="group" aria-label="${esc(say)}"><defs><linearGradient id="nite" gradientUnits="userSpaceOnUse" x1="150" y1="280" x2="30" y2="120"><stop offset="0" stop-color="#4b57c9"/><stop offset="1" stop-color="#7f8cff"/></linearGradient></defs>
    <circle class="tr" cx="150" cy="150" r="${DIAL.r}"/><path class="tk" d="${ticks(false)}"/><path class="tk on" d="${ticks(true)}"/>${[0, 6, 12, 18].map(q => { const [cx, cy] = dialAt(q * 60, 90); return `<text x="${cx}" y="${cy}" dy=".36em">${q}</text>`; }).join('')}
    ${night ? pill(night.a, night.b, !T, '', at(night.a + CAP, 14, `<g class="mn">${MOON}</g>`), 'm:sleep_hours', T ? `Tonight, in bed by ${T.bed} and up at ${T.wake}` : `Sleep, ${m.bedtime} to ${m.wake_time}`) : ''}
    ${S.map(({ s, did, a, b }) => pill(a, b, did, sc(s.sport), at((a + b) / 2, 17, `<g class="sp">${SP_PATH[s.sport] || ''}</g>`), 's:' + sesId(s), `${s.start} ${titleOf(s)}, ${did ? 'done' : 'planned'}`)).join('')}
    ${live ? `<g class="nw" style="--a:${(now / 4 + 180).toFixed(1)}deg"><path d="M150 52V5"/><path d="M150 52V5"/></g>` : ''}</svg>
    <div class="dlc"${ddA(live ? 'day:' + date : 'm:readiness_score')} aria-label="${esc(`${x ? HEAD[fl] : 'No morning data yet'}. Open the day`)}"><b>${left ? hm(left) : v ?? FLAG_SYM[fl] ?? '–'}</b><span>${v != null && FLAG_SYM[fl] ? `<i>${FLAG_SYM[fl]}</i> ` : ''}${left ? 'if you sleep now' : x ? live || fl === 'none' ? HEAD[fl] : `${cap1(fl)} morning` : 'No morning yet'}</span></div></div>`;
}
// The hand moves while the screen stays open.
function dialTick() { const e = $('#app .dl[data-now]'); if (e && e.dataset.now !== String(nowMin()) && !e.contains(document.activeElement)) e.outerHTML = dayDial(today()); }
function readyCard(m, dy, ld, fl) {
  const T = tonightSay(), last = ld && D.daily.filter(gotNight).pop(), say = T ? `<b>${T[0]}</b> ${T[1]}` : '', open = `<section class="card rdy f-${fl}" style="--fc:${fl === 'none' ? 'var(--faint)' : `var(--${fl})`}">`;
  if (!dy && T && new Date().getHours() < 4) return `${open}<div class="dlw">${dayDial(today())}</div><p class="dll">${nb(T[2] || say)}</p>${mornings()}</section>`;
  if (!dy) return `${open}<div class="dlw">${dayDial(today())}</div><p class="dll">${say || `${last ? `Last Garmin morning: ${esc(fd(last.date))}.` : 'Waiting for the first Garmin morning.'}${D.feed ? ' Open Garmin Connect so the watch syncs.' : ''}`}</p>
    <button class="btn ghost"${ddA('tell:morning').replace(/ role="button" tabindex="0"/, '')}>${toldAt('morning') ? `✓ Sent ${esc(toldAt('morning'))}` : 'Morning check-in'}</button>${mornings()}</section>`;
  return `${open}<div class="dlw">${dayDial(today())}${vitals(m)}</div><p class="dll">${nb(say || esc(readySay(m, fl)))}</p>${mornings()}</section>`;
}
function scrToday() {
  const t = today(), dy = D.daily.find(x => x.date === t && gotNight(x)) || null, ld = dy || lastDaily(), m = dy || {}, fl = FLAGS.includes(m.readiness_flag) ? m.readiness_flag : 'none', sess = D.sessions.filter(s => s.date === t);
  return `<div class="rf tdy"><div><h1>Today</h1><p class="h1s">${esc(fd(t, { weekday: 'long', day: 'numeric', month: 'long' }))}</p></div>${API && !D.feed?.sync ? refreshBtn() : ''}</div>
  <div class="cols"><div>${safe('readiness', () => readyCard(m, dy, ld, fl))}
  ${safe('training', () => todayTraining(sess, m))}</div>
  <div>${safe('week', () => { const W = weekHead(), N = nextCard(); return W || N ? `<h2>This week and next</h2><section class="card twk">${W}${N}</section>` : ''; })}
  ${safe('food', nutTodayCard)}
  ${todayList()}</div></div>`;
}
// ---------- the week ----------
// Days you can't train: kept on this phone, each with the day you said so. The draft and the moves work around them.
const offMarks = () => { const m = keep.get('im_off'), from = ymd(addD(pd(today()), -28)); return Object.fromEntries(Object.entries(m && typeof m === 'object' && !Array.isArray(m) ? m : {}).filter(([d]) => d >= from)); };
const offDays = () => Object.keys(offMarks()).filter(d => d >= today()).sort();
const offIn = n => { const [a, b] = weekRange(n); return offDays().filter(d => d >= a && d <= b); };
function offSet(d) { const m = offMarks(); if (m[d]) delete m[d]; else m[d] = today(); keep.set('im_off', m); again(); }
// Weeks without a bike or a pool, kept the same way: { week: { bike: the day you said so } }.
const AWAY = { bike: 'No bike', swim: 'No pool' };
const awayMarks = () => { const m = keep.get('im_away'), from = ymd(addD(pd(today()), -90)), o = {}; for (const [n, x] of Object.entries(m && typeof m === 'object' && !Array.isArray(m) ? m : {})) for (const k in AWAY) if (typeof x?.[k] === 'string' && x[k] >= from) (o[n] ??= {})[k] = x[k]; return o; };
const awayIn = n => Object.keys(awayMarks()[n] || {});
function awaySet(n, k) { const m = awayMarks(); if (m[n]?.[k]) delete m[n][k]; else (m[n] ??= {})[k] = today(); keep.set('im_away', m); again(); }
const limited = n => offIn(n).length + awayIn(n).length > 0;
// Seven taps, one for each day of the week. A day that has passed is locked.
function offRow(n) {
  const [a, b] = weekRange(n), t = today(), O = offIn(n), W = awayIn(n);
  return `<div><div class="ofr" role="group" aria-label="Days you can’t train">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = ymd(addD(pd(a), i)), on = O.includes(d); return `<button data-off="${d}" aria-pressed="${on}"${d < t ? ' disabled' : ''} aria-label="${esc(fd(d))}"><small>${esc(fd(d, { weekday: 'short' }))}</small><b>${pd(d).getDate()}</b></button>`; }).join('')}</div>
    <div class="ofr two" role="group" aria-label="What is missing this week">${Object.entries(AWAY).map(([k, l]) => `<button data-away="${n}:${k}" aria-pressed="${W.includes(k)}"${b < t ? ' disabled' : ''}>${spIc(k)}<b>${l}</b></button>`).join('')}</div></div>`;
}
// The app's draft for a week the coach has not written. What the coach did write stays, the draft fills the rest.
// This week's and the next one's are already among the sessions (Plan.standIn). The weeks after them are drawn up only when you look at them.
let DR = null;
function draftOf(n) {
  if (D.drafts?.[n]) return D.drafts[n];
  const [a] = weekRange(n), t = today(); if (!a || a <= ymd(addD(pd(t), 7)) || !Coach.unwritten(D, n)) return null;
  const off = offIn(n), key = [n, t, ...off, ...awayIn(n)].join('|');
  if (DR?.key !== key || DR.d !== D) DR = { key, d: D, dr: Plan.draft(D, n, t, { off }) };
  return DR.dr && (DR.dr.sessions.length || DR.dr.dropped.length) ? DR.dr : null;
}
// What the draft changes against the season plan, with the reason once for all the sessions it holds for.
function draftWhy(dr) {
  const list = L => { const G = new Map(); for (const [why, say] of L) G.set(why, [...(G.get(why) || []), say]); return `<ul class="drw">${[...G].map(([why, x]) => `<li><b>${esc(x.join('. '))}</b><small>${esc(why.replace(/\.$/, ''))}</small></li>`).join('')}</ul>`; };
  return (dr.dropped.length ? list(dr.dropped.map(x => [x.why, `Left out: ${x.label}`])) : '') + (arr(dr.notes).length ? `<ul class="drw">${dr.notes.map(x => `<li><b>${esc(x)}</b></li>`).join('')}</ul>` : '') + (dr.changes.length ? `<details class="rmr"${ddKeep('drw')}><summary>Why it is not exactly the season plan</summary>${list(dr.changes.map(c => [c.why, `${c.label} ${c.to} min, not ${c.from}`]))}</details>` : '');
}
function draftCard(n, dr) {
  const told = toldAt('week:' + n), some = dr.have.length;
  return `<section class="card drc"><div class="drh">${ico(DRAFT, 'var(--tint)', 26)}<div><b>${dr.outline ? 'An outline' : some ? 'Partly written' : 'The app’s draft'}</b><p>${dr.outline ? 'The season plan, laid out on days. The coach writes the real week closer to it, after what you have done.' : `${some ? 'The coach has started this week. The app drafted the rest' : 'The coach has not written this week yet. This is a draft'} from the season plan, your last weeks and our rules.`}</p></div></div>
    <p class="drq">Not free on a day, or no bike or pool this week? Tap it and the week changes.</p>${offRow(n)}
    ${dr.outline ? '' : `<button class="btn"${ddA('tell:week:' + n).replace(' role="button" tabindex="0"', '')}>${told ? `✓ Copied at ${esc(told)} · open again` : 'Send it to the coach'}</button>`}${draftWhy(dr)}</section>`;
}
// The week as seven columns. Height = time, full = done, pale = planned, grey = skipped, or not today.
const wkLen = s => s.status === 'done' ? Coach.sesMin(s) || s.planned_min || 0 : s.now?.min || s.planned_min || 0;
function weekShape(days, L) {
  const t = today(), by = days.map(d => L.filter(s => s.date === d)), sum = A => A.reduce((x, s) => x + wkLen(s), 0), mx = Math.max(60, ...by.map(sum)), cls = s => s.status === 'done' ? 'y' : isOff(s) ? 'x' : 'p';
  return `<div class="wsh">${days.map((d, i) => { const A = by[i], v = sum(A.filter(s => cls(s) !== 'x')); return `<span${d === t ? ' class="now"' : ''}${ddA('day:' + d)} aria-label="${esc(`${fd(d)}: ${A.map(s => `${titleOf(s)} ${s.status || 'planned'}`).join(', ') || 'rest'}${v ? `, ${hm(v)}` : ''}`)}"><em><small>${v ? hm(v) : ''}</small>${[...A].reverse().map(s => `<i class="${cls(s)}" style="height:${Math.max(4, Math.round(wkLen(s) / mx * 76))}px;--s:${sc(s.sport)}"></i>`).join('')}</em><small>${esc(fd(d, { weekday: 'narrow' }))}</small></span>`; }).join('')}</div>`;
}
// Each sport against its own plan, all on one time scale. The notch is 80%: enough for that sport to move up next week.
function sportBars(all, lk, ahead, notch) {
  const ss = all.filter(s => !isExtra(s)), ex = extraRows(all.filter(isExtra), lk); if (!ss.length) return ex || '<div class="nd">No sessions this week</div>';
  const per = {}; for (const s of ss) { const k = s.sport || 'other'; per[k] ??= { p: 0, d: 0, n: 0, dn: 0 }; per[k].p += planMin(s); per[k].d += doneMin(s); per[k].n++; per[k].dn += s.status === 'done' ? 1 : 0; }
  const top = Math.max(1, ...Object.values(per).map(x => Math.max(x.p, x.d)));
  return Object.keys(per).sort((x, y) => SPORTS.indexOf(x) - SPORTS.indexOf(y)).map(k => { const { p, d, n, dn } = per[k], ring = k === 'rings', ok = !ahead && (ring ? dn >= n : p && d >= p * .995), pc = v => (v / top * 100).toFixed(1);
    return `<div class="spb"${lk ? ddA('sp:' + k) : ''} style="--s:${sc(k)}">${spIc(k) || '<span class="dot"></span>'}<span>${esc(SPORT_NAME[k] || k)}</span>${ring ? `<u class="dts">${Array.from({ length: n }, (_, i) => `<i${i < dn ? ' class="y"' : ''}></i>`).join('')}</u>` : `<u><i style="width:${pc(p)}%"></i>${ahead ? '' : `<i class="y" style="width:${pc(d)}%"></i>`}${notch && p ? `<s style="left:${pc(p * .8)}%"></s>` : ''}</u>`}<em>${ring ? (ahead ? n : `<b>${dn}</b> of ${n}`) : ahead ? `<b>${hm(p)}</b>` : `<b>${hm(d)}</b> of ${hm(p)}`}${ok ? '<span class="ok">✓</span>' : ''}</em></div>`; }).join('') + ex;
}
// Extras: time done, load and calories. No target and no bar, because nothing is asked of them.
function extraRows(ss, lk) {
  if (!ss.length) return '';
  const R = formModel().R;
  return Coach.EXTRA.filter(k => ss.some(s => s.sport === k)).map(k => {
    const L = ss.filter(s => s.sport === k), dn = L.filter(s => s.status === 'done'), pl = L.filter(s => (s.status || 'planned') === 'planned').length;
    const lds = dn.map(s => sesLoad(s, R)).filter(Boolean), ld = lds.reduce((a, x) => a + x.v, 0), cal = dn.reduce((a, s) => a + (smVal(s, 'calories') || 0), 0);
    const sub = ['extra', ld ? `load ${lds.some(x => x.est) ? '~' : ''}${Math.round(ld)}` : '', cal ? `${kc(cal)} kcal` : '', dn.length && pl ? `${pl} planned` : ''].filter(Boolean).map(x => `<span class="nb">${esc(x)}</span>`).join(' · ');
    return `<div class="spb ex"${lk ? ddA('sp:' + k) : ''}>${spIc(k)}<span>${esc(SPORT_NAME[k])}</span><u>${sub}</u><em>${dn.length ? `<b>${hm(dn.reduce((a, s) => a + extraMin(s), 0))}</b>` : pl ? 'planned' : 'skipped'}</em></div>`; }).join('');
}
// What the week comes to, its shape over the days, and each sport against its plan.
function weekSum(n, T, L, days, dr) {
  const [a, b] = weekRange(n), t = today(), ahead = a > t, main = L.filter(s => !isExtra(s)), total = dr ? dr.total : T.planned, K = ahead || dr ? null : Coach.weekCheck(D, n, t);
  const due = main.filter(s => s.date < t || (s.date === t && s.status !== 'planned')), done = due.filter(s => s.status === 'done'), score = avg(done.map(s => gradeOf(s)?.score)), sl = avg(D.daily.filter(x => x.date >= a && x.date <= b && x.date <= t).map(x => x.sleep_hours));
  const head = ahead || dr ? `<b>${esc(hrs(total || T.target) ?? '—')}</b><span>${total ? 'planned' : 'in the season plan'}</span>${total && T.target && Math.abs(total - T.target) > 4 ? `<em>season plan ${esc(hrs(T.target))}</em>` : ''}`
    : `<b>${esc(hrs(T.done) ?? '0:00')}</b><span>${T.ref ? `of ${esc(hrs(T.ref))}` : 'done'}</span>${T.pct != null ? `<em>${T.pct}%</em>` : ''}`;
  return `<section class="card wsm" data-dd="wk:${n}"><div class="wsh0"${ddA('wk:' + n)}>${head}</div>${main.length || L.length ? weekShape(days, L) : ''}${L.length ? `<div class="spbs">${sportBars(L, true, ahead || !!dr, K && K.sports.length && !T.w?.recovery_week)}</div>${K && K.sports.length && !T.w?.recovery_week && !ahead && !dr ? `<p class="nch"><s></s>${Coach.WEEK.hold}%: enough for the sport to move up next week</p>` : ''}` : ''}
    ${!ahead && !dr && done.length ? figBox([{ v: `${done.length} of ${main.length}`, l: 'sessions' }, ...(score != null ? [{ v: String(r1(score)), l: 'average score' }] : []), ...(sl != null ? [{ v: hh(sl), l: 'sleep a night' }] : [])]) : ''}</section>`;
}
// The numbers of a session that fit under its name in a list.
const UNIT = { metres: 'm', 'per 100 m': '/100 m', 'min/km': '/km', watts: 'W' };
const KEYFIG = { swim: /^per 100/, run: /^min\/km/, bike: /^watts/ }; // the one number that says how a session went
const aimOf = (s, k = 2) => (s.status === 'done' ? (F => [...F].sort((a, b) => KEYFIG[s.sport]?.test(b.l) - KEYFIG[s.sport]?.test(a.l)).slice(0, scoreTxt(s) ? 1 : 2))(doneFigs(s).filter(f => !/^(time|of |minutes)/.test(f.l))) : (e => e ? figList(e) : figList(s, adjOf(s)))(easyOf(s))).filter(f => !/^(time|of |minutes)/.test(f.l)).slice(0, k).map(f => { const u = f.l.split(',')[0]; return `${f.l === 'load' ? 'load ' : ''}${f.v}${f.l === 'load' ? '' : ` ${UNIT[u] || u}`}`.replace(/ /g, '\u00a0'); }).join(' · '); // a number and its unit stay on one line
const scoreTxt = s => { const g = gradeOf(s), v = s.status === 'done' && !isExtra(s) && VERDICT[g?.verdict]; return v ? `<span style="color:${v[1]}" aria-label="${esc(v[0])}">${VSYM[g.verdict]}${isNum(g.score) ? ` ${esc(g.score)}/10` : ''}</span>` : ''; };
// A planned session that should have been over two hours ago, and nothing was logged.
const lateOf = s => (s.status || 'planned') === 'planned' && (s.date < today() || (s.date === today() && !!s.start && Coach.toMin(s.start) + (s.planned_min || 60) < nowMin() - 120));
// One session in a list: what it is, its numbers, and the time against the plan.
function wkRow(s, n, tag) {
  const st = s.status || 'planned', w = s.now, off = isOff(s), k = Coach.weekOfSes(D, s), dn = st === 'done', plan = isStrength(s) ? (s.planned_min ? `${s.planned_min} min` : '') : hm(s.planned_min) ?? '', len = w ? '' : isStrength(s) ? (isNum(s.actual?.min) && dn ? `${Math.round(s.actual.min)} min` : plan) : lenTxt(s), q = dn ? quotaTxt(s) : '', late = lateOf(s) && !off;
  const sub = [scoreTxt(s), ...[w && off ? (w.rest ? 'Rest today, your choice' : w.moves ? 'Not today, it needs a green morning' : 'Nothing logged today') : off ? [cap1(st), s.note].filter(Boolean).join(' · ') : aimOf(s), w?.easy ? 'easy instead' : '', wetFor(s)?.rain ? 'rain likely' : '', k !== n && k != null && !s.draft ? `counts for week ${k}` : '', late ? 'nothing logged yet' : '', st === 'planned' && !late && awayIn(n).includes(s.sport) ? `you marked ${AWAY[s.sport].toLowerCase()} this week` : ''].map(esc)].filter(Boolean).join(' · ');
  return `<div class="wkr${off ? ' x' : ''}"${ddA('s:' + sesId(s))}>${spIc(s.sport, 1)}<div><b><u>${esc(titleOf(s))}</u>${star(s)}${tag ? '<span class="dtg">Draft</span>' : ''}</b>${sub ? `<small>${sub}</small>` : ''}</div><em>${w ? `${esc(s.start || '')}<small>${plan ? `<s>${esc(plan)}</s>` : ''}${w.min ? ` ${esc(hm(w.min))}` : ''}</small>` : st === 'planned' && s.start ? `${esc(s.start)}<small>${esc(len)}</small>` : `${esc(len)}${q ? `<small>of ${esc(q)}</small>` : ''}`}</em></div>`;
}
// A day's food in one quiet line: what was eaten, or the plan for a day ahead. The day itself opens the rest.
function foodLine(x, d) {
  const n = x?.nutrition, P = Coach.foodPlan(n), ate = d <= today() && isNum(n?.kcal_in) ? n.kcal_in : null; if (ate == null && !P) return '';
  return `<p class="wkc"${ddA('day:' + d)}>${ate != null ? `${kc(ate)} kcal eaten${P ? `, planned ~${kc(P.kcal)}` : ''}` : `Eat ~${kc(P.kcal)} kcal (est.)`}</p>`;
}
function weekDays(n, T, L, days, dr) {
  const [a, b] = weekRange(n), t = today(), O = offIn(n), some = dr && dr.have.length;
  const day = d => { const A = L.filter(s => s.date === d), x = D.daily.find(x => x.date === d), rf = x?.readiness_flag, o = O.includes(d);
    return `<div class="wd1${d === t ? ' now' : ''}"><div class="wdd"${ddA('day:' + d)}><small>${esc(fd(d, { weekday: 'short' }))}</small><b>${pd(d).getDate()}</b>${FLAGS.includes(rf) ? `<i class="f-${rf}" role="img" aria-label="Morning ${rf}">${FLAG_SYM[rf]}</i>` : ''}</div>
      <div>${A.map(s => wkRow(s, n, some && s.draft)).join('') || `<p class="wrs">${o ? 'Not free' : L.length ? 'Rest' : '—'}</p>`}${o && A.length ? '<p class="wko">You marked this day as not free</p>' : ''}${foodLine(x, d)}</div></div>`; };
  const moved = T.ss.filter(s => s.date < a || s.date > b), open = !dr && b >= t && T.ss.some(s => s.status === 'planned' && s.date >= t && !isExtra(s));
  return `<h2>Days</h2><section class="card wdl">${days.map(day).join('')}${moved.length ? `<div class="wd1"><div class="wdd"><small>Moved</small></div><div>${moved.map(s => wkRow({ ...s, note: [fd(s.date), s.note].filter(Boolean).join(' · ') }, n)).join('')}</div></div>` : ''}</section>
    ${open ? `<button class="lnkb sm"${ddA('tell:off:' + n).replace(' role="button" tabindex="0"', '')}>${limited(n) ? `${esc([O.length ? `Not free: ${O.map(d => fd(d, { weekday: 'short' })).join(', ')}` : '', ...awayIn(n).map(k => AWAY[k])].filter(Boolean).join(' · '))} · see what changes` : 'Not free on a day? No bike or pool?'}</button>` : ''}`;
}
// The coach's week against the plan's rules. Only the coach can change it, so there is one button that asks.
function rulesCard(n) {
  const [a, b] = weekRange(n), t = today(), L = Plan.audit(D, n, t); if (!L.length) return '';
  const told = toldAt('fix');
  return `<section class="card rlc"><b>${plural(L.length, 'thing')} in this week ${L.length > 1 ? 'break' : 'breaks'} our rules</b><ul class="fct">${L.map(x => `<li class="n"${x.id ? ddA('s:' + x.id) : ''}><i aria-hidden="true">!</i>${esc(x.text)}</li>`).join('')}</ul><button class="btn ghost"${ddA('tell:fix').replace(' role="button" tabindex="0"', '')}>${told ? `✓ Asked ${esc(told)}` : 'Ask the coach to fix it'}</button></section>`;
}
// The weekly close-out the coach does, worked out live: is this week strong enough to add volume after it?
const weekVerdict = K => Notes.week(K, today());
// The first two days of a week: how the last one ended and what this one does with it.
function lastWeekRow() {
  const n = curWeekNo(), [a] = weekRange(n), t = today(), K = a && n > 1 && t <= ymd(addD(pd(a), 1)) ? Coach.weekCheck(D, n - 1, t) : null; if (!K?.rows.length) return '';
  const T = Coach.weekTotals(D, n - 1), V = weekVerdict(K).V;
  return `<button class="lrow2" data-goweek="${n - 1}">${ico(FLAG, V[1], 24)}<div><b>Week ${n - 1}: ${hm(T.done) || '0:00'} of ${hm(T.planned || T.target)}</b><small>${esc(V[0])}</small></div><em>›</em></button>`;
}
function weekCheckCard(n) {
  const K = Coach.weekCheck(D, n, today()); if (!K || !K.rows.length) return ''; const { V, would } = weekVerdict(K);
  const sym = r => r.ok === true ? ['✓', 'ok', 'OK'] : r.ok === false ? ['!', 'no', 'Not met'] : ['·', 'na', 'Open'], row = r => { const y = sym(r); return `<div class="chk"><i class="${y[1]}" role="img" aria-label="${y[2]}">${y[0]}</i><span>${esc(r.k)}<small>${esc(r.need)}</small></span><b>${esc(r.v)}</b></div>`; };
  const bad = K.rows.filter(r => r.ok === false), ok = K.rows.filter(r => r.ok !== false);
  return `<h2>Week check</h2><section class="card wck"><b class="wv" style="color:${V[1]}">${esc(V[0])}</b><p>${esc(V[2])}</p>${bad.map(row).join('')}
    <details class="rmr"${ddKeep('wck')}><summary>${bad.length ? `${plural(ok.length, 'other check')}` : `All ${plural(K.rows.length, 'check')}`.replace('All 1 check', 'The check')}</summary><div>${ok.map(row).join('')}
    ${K.miss.length ? `<p>Missed: ${esc(K.miss.map(titleOf).join(', '))}.</p>` : ''}${K.cut.length ? `<p>Cut short: ${esc(K.cut.map(titleOf).join(', '))}.</p>` : ''}
    <p>${K.call && K.call.go !== 'hold' && K.bad.some(r => !r.sp || !K.call.sports.includes(r.sp)) ? `By the plan’s own rules ${esc(would)} would wait. The coach decided to move on.` : K.call ? 'The checks are the plan’s own rules. The coach made the final call.' : 'The plan’s own rules. The coach makes the final call.'}</p></div></details></section>`;
}
// What the extras gave this week, in words: what they train, and whether they stood in for easy sessions that were missed.
const EX_GIVES = { hike: 'Easy endurance and time on your feet', climb: 'Pulling and grip strength', mobility: 'Range of motion and recovery' };
function extrasBox(T, n, over) {
  const X = Coach.extrasOf(D, T.ss, today()); if (!X) return ''; const said = Coach.extrasSaid(D, n);
  const hike = X.by.some(x => x.k === 'hike'), what = X.gap.map(s => titleOf(s)).join(', '), sp = [...new Set(X.gap.map(s => s.sport))].map(k => k === 'bike' ? 'the bike' : 'your running').join(' or ');
  const say = !hike ? '' : X.miss ? (X.share == null || !X.load ? '' : X.share >= .8 ? `You missed ${hm(X.miss)} of easy training (${what}). The hiking gave about the same training load, so your easy endurance is covered.`
      : X.share >= .3 ? `You missed ${hm(X.miss)} of easy training (${what}). The hiking made up about ${Math.round(X.share * 10) * 10}% of its load.` : `You missed ${hm(X.miss)} of easy training (${what}). The hiking was too light to make up for it.`) + (X.load && X.share >= .3 ? ` It is not practice for ${sp}, so the week’s percentage stays the same.` : '')
    : over ? 'No easy run or ride was missed, so the hiking came on top of the plan.' : '';
  return `<div class="exb"><b>What the extras gave you</b>${X.by.map(x => `<p>${esc(SPORT_NAME[x.k])}: ${esc(EX_GIVES[x.k].replace(/^./, c => c.toLowerCase()))}.</p>`).join('')}${say ? `<p>${esc(say)}</p>` : ''}${said ? `<p class="sub">The coach wrote: ${esc(said)}.</p>` : ''}</div>`;
}
function scrWeek() {
  const cur = curWeekNo(), maxW = D.weeks.length ? D.weeks[D.weeks.length - 1].week : cur, n = weekSel ?? cur, t = today();
  const [a, b] = weekRange(n), T = Coach.weekTotals(D, n), w = T.w, ph = phaseById(w?.phase), days = a ? [0, 1, 2, 3, 4, 5, 6].map(i => ymd(addD(pd(a), i))) : [], dr = a ? draftOf(n) : null, L = dr && !D.drafts?.[n] ? [...T.ss, ...dr.sessions].sort((x, y) => (x.date + (x.start || '')).localeCompare(y.date + (y.start || ''))) : T.ss;
  const focus = Plan.focusOf(D, n, L), over = b < t || (b === t && !T.ss.some(s => s.status === 'planned')), X = L.some(isExtra) ? extrasBox(T, n, over) : '';
  return `<div class="wnav"><button data-wk="${n - 1}" ${n <= 1 ? 'disabled' : ''} aria-label="Previous week">‹</button>
    <div class="mid"><b>Week ${n}</b><span class="sub">${a ? esc(fd(a, { day: 'numeric', month: 'short' })) + ' – ' + esc(fd(b, { day: 'numeric', month: 'short' })) : ''}${ph ? ' · ' + esc(ph.name) : ''}${w?.recovery_week ? ' · <span class="rec">Recovery</span>' : ''}</span></div>
    <button data-wk="${n + 1}" ${n >= maxW ? 'disabled' : ''} aria-label="Next week">›</button></div>
  ${focus ? `<p class="wfo">${esc(focus)}</p>` : ''}${n !== cur ? `<button class="lnkb sm wbk" data-wk="${cur}">Back to this week</button>` : ''}
  <div class="wgr"><div class="wga">${dr ? safe('draft', () => draftCard(n, dr)) : ''}${safe('sum', () => weekSum(n, T, L, days, a > t ? dr : null))}</div>
  <div class="wgb">${safe('rules', () => rulesCard(n))}${safe('days', () => weekDays(n, T, L, days, dr))}</div>
  <div class="wgc">${safe('week check', () => weekCheckCard(n))}${X ? `<section class="card" style="margin-top:12px">${X}</section>` : ''}</div></div>`;
}
// The whole season in one picture: a bar for every week, pale for the plan and full for what was done, with the phases under it.
const CURVE = { hours: ['Hours', 'var(--ink)', 'biggest week so far'], long_run: ['Long run', 'var(--run)', 'longest so far'], long_ride: ['Long ride', 'var(--bike)', 'longest so far'], swim: ['Swim', 'var(--swim)', 'most in a week so far'] };
let planKey = 'hours';
// A bar with a rounded top that stands flat on its line.
const barPath = (x, y, w, b) => { const h = b - y, r = Math.min(4, w / 2, h); return h <= 0 ? '' : `M${x.toFixed(1)},${b}V${(y + r).toFixed(1)}Q${x.toFixed(1)},${y.toFixed(1)} ${(x + r).toFixed(1)},${y.toFixed(1)}H${(x + w - r).toFixed(1)}Q${(x + w).toFixed(1)},${y.toFixed(1)} ${(x + w).toFixed(1)},${(y + r).toFixed(1)}V${b}Z`; };
function seasonSvg(W, H, key) {
  const C = Plan.curve(D, key, today()), cur = curWeekNo(), c = CURVE[key][1], L = 30, T = 18, B = H - 42, iw = W - L, sw = iw / Math.max(1, C.length), bw = Math.max(2, Math.min(20, sw - 1.6)), hi = Math.max(60, ...C.map(x => Math.max(x.plan || 0, x.did || 0))), stp = hi > 480 ? 240 : hi > 200 ? 120 : 60;
  const Y = v => B - v / (hi * 1.02) * (B - T), X = i => L + i * sw + sw / 2; let g = '';
  for (let v = stp; v <= hi; v += stp) g += `<line x1="${L}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${Y(v) + 4}" fill="var(--faint)" font-size="11.5" text-anchor="end">${v / 60} h</text>`;
  const ci = C.findIndex(x => x.week === cur);
  if (ci >= 0) g += `<rect x="${X(ci) - sw / 2 - 1.5}" y="${T - 2}" width="${sw + 3}" height="${B - T + 2}" rx="3" fill="rgba(255,255,255,.12)"/><text x="${Math.max(L + 2, X(ci) - 12)}" y="${T - 7}" fill="var(--ink2)" font-size="11.5" font-weight="600">Now</text>`;
  C.forEach((x, i) => { const l = X(i) - bw / 2; if (x.plan) g += `<path d="${barPath(l, Y(x.plan), bw, B)}" fill="${c}" opacity="${x.rec ? .2 : .36}"/>`; if (x.did) g += `<path d="${barPath(l, Y(x.did), bw, B)}" fill="${c}"/>`; });
  g += `<line x1="${L}" x2="${W}" y1="${B}" y2="${B}" stroke="var(--line)"/>`;
  C.forEach((x, i) => { if (arr(D.tests).some(y => y && y.week === x.week)) g += `<circle cx="${X(i)}" cy="${B + 8}" r="2.2" fill="var(--yellow)"/>`; });
  // The phases: a strip with a name wherever it fits.
  for (const p of D.phases) {
    const a = C.findIndex(x => x.week === p.week_from), z = C.findIndex(x => x.week === p.week_to); if (a < 0 || z < 0) continue;
    const x0 = X(a) - sw / 2 + 1, w = (z - a + 1) * sw - 2, on = cur >= p.week_from && cur <= p.week_to, name = [p.name, p.name.split(' ')[0], p.name.replace(/-.*/, '')].find(s => s.length > 3 && s.length * 6.1 <= w + 2);
    g += `<rect x="${x0}" y="${B + 15}" width="${w}" height="5" rx="2.5" fill="${on ? 'var(--ink)' : 'rgba(255,255,255,.22)'}"/>${name ? `<text x="${x0 + w / 2}" y="${B + 35}" text-anchor="middle" fill="${on ? 'var(--ink)' : 'var(--mute)'}" font-size="11.5" font-weight="${on ? 600 : 400}">${esc(name)}</text>` : ''}`;
  }
  HIT = { T, B, x: C.map((_, i) => X(i)), rows: C.map(x => { const tt = arr(D.tests).filter(y => y && y.week === x.week).map(y => y.test).join(', ');
    return { t: `Week ${x.week} · ${fd(x.start, { day: 'numeric', month: 'short' })}${x.rec ? ' · Recovery' : ''}`, go: x.week, v: [...(x.plan ? [{ c, l: 'Plan', v: hm(x.plan), y: null }] : []), ...(x.did != null ? [{ c, l: 'Done', v: hm(Math.round(x.did)) || '0:00', y: x.did ? Y(x.did) : null }] : []), ...(tt ? [{ c: 'var(--yellow)', l: 'Tests', v: tt, y: null }] : [])] }; }) };
  return g;
}
function seasonCard() {
  const C = Plan.curve(D, planKey, today()), best = Math.max(0, ...C.map(x => x.did || 0)), top = C.reduce((b, x) => x.plan && (!b || x.plan > b.plan) ? x : b, null), has = k => Plan.curve(D, k, today()).some(x => x.plan);
  charts.push(['cSeason', (W, H) => seasonSvg(W, H, planKey)]);
  return `<section class="card sea"><div class="sg" role="group" aria-label="What the chart shows">${Object.keys(CURVE).filter(has).map(k => `<button data-pk="${k}" aria-pressed="${planKey === k}">${CURVE[k][0]}</button>`).join('')}</div>
    <div class="seh"><div><b>${esc(hm(Math.round(best)) ?? '0:00')}</b><small>${CURVE[planKey][2]}</small></div>${top ? `<div><b>${esc(hm(top.plan))}</b><small>at the peak, week ${esc(top.week)}</small></div>` : ''}</div>
    <div class="fig" id="cSeason" role="img" aria-label="${esc(`${CURVE[planKey][0]} for every week of the season. ${hm(Math.round(best)) ?? '0:00'} ${CURVE[planKey][2]}${top ? `, ${hm(top.plan)} at the peak in week ${top.week}` : ''}.`)}"><svg aria-hidden="true"></svg></div>
    <div class="lg"><span><i style="background:${CURVE[planKey][1]}"></i>Done</span><span><i style="background:${CURVE[planKey][1]};opacity:.36"></i>Plan</span>${D.tests?.length ? '<span><i class="dt"></i>Test week</span>' : ''}</div></section>`;
}
// What a phase is for and how it gets there. Goals: against your last 30 days in the phase you are in, as plain numbers in the others.
function phaseBody(p, now) {
  const X = Plan.phaseText(p.id), G = Plan.phaseGoals(D, p.id, today());
  return `${X ? `<p class="pha">${esc(X.aim)}</p><ul class="hw">${X.how.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${G.length ? `<p class="phg">${now ? 'Where you are, and where this phase takes you' : 'Where it takes you'}</p>${now
    ? `<div class="spbs">${G.map(g => `<div class="spb" style="--s:${g.sport ? sc(g.sport) : 'var(--ink2)'}">${g.sport ? spIc(g.sport) : ico(CLOCK, 'var(--ink2)', 22)}<span>${esc(g.k.replace(' a week', ''))}</span><u><i style="width:100%"></i><i class="y" style="width:${Math.min(100, g.now / g.to * 100).toFixed(1)}%"></i></u><em><b>${esc(hm(Math.round(g.now)) ?? '0:00')}</b> of ${esc(hm(g.to))}</em></div>`).join('')}</div>`
    : figBox(G.map(g => ({ v: hm(g.to), l: g.k.toLowerCase() })))}` : ''}`;
}
// One week in the plan: the hours, done over planned, and what is special about it. It opens the week itself.
function weekRow(w, cur, mxH) {
  const past = w.start && w.start <= today(), dn = past ? wkMin(w) / 60 : null, tg = isNum(w.target_hours) ? w.target_hours : null, ts = arr(D.tests).filter(x => x && x.week === w.week), pc = h => Math.min(100, (h || 0) / mxH * 100).toFixed(1);
  const sub = [w.recovery_week ? '<span class="rec">Recovery</span>' : '', ts.length ? `Test${ts.length > 1 ? 's' : ''}: ${ts.map(x => esc(x.test) + (x.done ? ' ✓' : '')).join(', ')}` : ''].filter(Boolean).join(' · ');
  return `<button class="pwk${w.week === cur ? ' cur' : ''}" data-goweek="${w.week}"><span><b>W${esc(w.week)}</b><small>${esc(fd(w.start, { day: 'numeric', month: 'short' }))}</small></span><span><u><i style="width:${pc(tg)}%"></i>${past ? `<i class="y" style="width:${pc(dn)}%"></i>` : ''}</u>${sub ? `<small>${sub}</small>` : ''}</span><em>${past ? `<b>${esc(hh(dn) ?? '0:00')}</b><small>of ${esc(hh(tg) ?? '—')}</small>` : `<b>${esc(hh(tg) ?? '—')}</b>`}</em></button>`;
}
function phaseNow(p, cur, mxH) {
  const L = D.weeks.filter(w => w.phase === p.id);
  return `<section class="card phn"><div class="phk"><span>Week ${cur - p.week_from + 1} of ${L.length}</span><em>to ${esc(fd(p.end, { day: 'numeric', month: 'short' }))}</em></div><h2>${esc(p.name)}</h2>${phaseBody(p, true)}
    <details class="rmr"${ddKeep('ph_' + p.id)}><summary>All ${L.length} weeks</summary><div class="pwl">${L.map(w => weekRow(w, cur, mxH)).join('')}</div></details></section>`;
}
function phaseFold(p, cur, mxH) {
  const L = D.weeks.filter(w => w.phase === p.id), gone = p.end && p.end < today(), top = Math.max(0, ...L.map(w => w.target_hours).filter(isNum)), dm = d => fd(d, { day: 'numeric', month: 'short' });
  return `<details class="phf"${ddKeep('ph_' + p.id)}><summary><div><b>${esc(p.name)}</b><small>${esc(`${dm(p.start)} to ${dm(p.end)} · ${plural(L.length, 'week')}`)}</small></div><em>${gone ? `<b>${esc(hm(L.reduce((x, w) => x + wkMin(w), 0)) ?? '0:00')}</b><small>done</small>` : top ? `<b>${esc(hh(top))}</b><small>biggest week</small>` : ''}</em></summary><div>${phaseBody(p)}<div class="pwl">${L.map(w => weekRow(w, cur, mxH)).join('')}</div></div></details>`;
}
// What comes next on the way: the first time something new happens, and the race.
function roadCard(cur) {
  const M = Plan.milestones(D, today()).filter(m => !m.past), rd = raceDate(), r = D.plan?.race, far = n => n <= 0 ? 'this week' : n === 1 ? 'next week' : `in ${n} weeks`;
  const icon = i => i.sport ? spIc(i.sport) : ico(i.kind === 'test' ? CLOCK : i.kind === 'phase' ? FLAG : PEAK, i.kind === 'test' ? 'var(--yellow)' : 'var(--ink2)', 24), date = d => `<div class="wdd"><small>${esc(fd(d, { month: 'short' }))}</small><b>${pd(d).getDate()}</b></div>`;
  const row = m => `<button class="wd1 rdm" data-goweek="${m.week}">${date(m.start)}<div>${m.items.map(i => `<span>${icon(i)}<b>${esc(i.text)}</b></span>`).join('')}<small>Week ${esc(m.week)}, ${far(m.week - cur)}</small></div></button>`;
  const race = `<button class="wd1 rdm" data-dd="${rd ? 'race' : 'tell:race'}">${rd ? date(rd) : `<div class="wdd">${ico(FLAG, 'var(--mute)', 24)}</div>`}<div><span><b>${esc(rd ? r?.name || 'Race day' : 'No race chosen yet')}</b></span><small>${rd ? esc(far(Math.ceil((pd(rd) - pd(today())) / 6048e5))) : 'Choose one, and the coach builds the weeks back from that day'}</small></div></button>`;
  return `<h2>Next on the way</h2><section class="card wdl rdl">${M.slice(0, 4).map(row).join('')}${M.length > 4 ? `<details class="rmr"${ddKeep('road')}><summary>${M.length - 4} more until ${esc(fd(D.plan?.horizon_end || M[M.length - 1].end, { month: 'long' }))}</summary><div>${M.slice(4).map(row).join('')}</div></details>` : ''}${race}</section>`;
}
const PEAK = '<path d="M3 19 9.5 7l4 7 2.5-4L21 19z"/>';
// The thinking behind the plan, each with a short read on the study it stands on.
const PLAN_WHY = [['easy-easy', 'Mostly easy, one hard session a week', 'Two hard ones from the build phase'], ['ten-percent', 'Small steps', 'Hours and long runs grow by up to 10% at a time'], ['recovery-week', 'Three weeks up, one week lighter', 'The lighter week is where the work settles'], ['strength-economy', 'Strength twice a week', 'It makes running and riding cost less'], ['lthr-test', 'Tests between the phases', 'New numbers move your zones'], ['brick', 'A run straight after the ride', 'From the build phase, to get used to heavy legs']];
function ddBasis() {
  return ddH('Why it is built like this', 'The ideas behind the plan. Tap one for a short read on the study it stands on.') + `<div class="lgrp">${PLAN_WHY.filter(x => READS.some(a => a.id === x[0])).map(x => `<button class="lrow2"${ddA('read:' + x[0]).replace(' role="button" tabindex="0"', '')}><div><b>${esc(x[1])}</b><small>${esc(x[2])}</small></div><em>${readMin(READS.find(a => a.id === x[0]))} min</em></button>`).join('')}</div>`;
}
function scrPlan() {
  const cur = curWeekNo(), W = D.weeks; if (!W.length) return `<h1>Plan</h1><div class="empty">The coach has not sent the week plan yet.</div>`;
  const mxH = Math.max(1, ...W.map(w => isNum(w.target_hours) ? w.target_hours : 0)), ph = D.phases, now = ph.find(p => cur >= p.week_from && cur <= p.week_to), rest = ph.filter(p => p !== now), lone = W.filter(w => !ph.some(p => p.id === w.phase)), d = x => fd(x, { day: 'numeric', month: 'short', year: 'numeric' }), nW = safe('waiting', () => String(waiting().length));
  return `<h1>Season plan</h1><p class="sub pls">${esc(`${plural(W.length, 'week')}, ${d(D.plan?.start_date || W[0].start)} to ${d(D.plan?.horizon_end || W[W.length - 1].end)}`)}</p>
  ${safe('season', seasonCard)}${now ? safe('phase', () => phaseNow(now, cur, mxH)) : ''}${safe('road', () => roadCard(cur))}
  ${rest.length ? `<h2>${now ? 'The other phases' : 'Phases'}</h2><div class="lgrp phs">${rest.map(p => safe('phase', () => phaseFold(p, cur, mxH))).join('')}</div>` : ''}${lone.length ? `<h2>Weeks</h2><div class="card pwl">${lone.map(w => weekRow(w, cur, mxH)).join('')}</div>` : ''}
  <h2>More</h2><div class="lgrp"><button class="lrow" data-dd="basis">Why it is built like this</button><a class="lrow" href="#tests">Zones and tests</a><a class="lrow" href="#rules">The rules we agreed</a><a class="lrow" href="#history">History and records</a><a class="lrow" href="#reads">All reads</a>${API && FURL ? `<button class="lrow" data-dd="phone">Notifications<span class="lst">${phoneOn() ? 'On' : 'Off'}</span></button>` : ''}<a class="lrow" href="#log">Coach and data${nW && nW !== '0' ? `<span class="lst">${nW}</span>` : ''}</a></div>`;
}
// ---------- charts ----------
function niceTicks(lo, hi, n = 4) {
  const span = hi - lo || 1, step0 = span / n, mag = 10 ** Math.floor(Math.log10(step0)), st = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => x >= step0);
  const out = []; for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) out.push(+v.toFixed(6)); return out;
}
// Lines, dots and bars over time. opt.xl: a label for each bar (week numbers), shown as often as they fit.
function lineSvg(W, H, xs, series, opt = {}) { // opt.head: room above the plot for the name of a line that runs along its top
  const L = 34, R = 8, T = opt.head || 10, B = 22, iw = W - L - R, ih = H - T - B;
  const all = series.flatMap(s => (s.vals || []).concat(s.flat != null ? [s.flat] : [])).filter(isNum);
  if (!all.length || xs.length < 1) return `<text x="${W / 2}" y="${H / 2}" fill="var(--faint)" text-anchor="middle" font-size="13">No data in this range</text>`;
  let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * .12 || 2; lo -= pad; hi += pad; if (opt.zero) lo = 0;
  const hasBars = series.some(s => s.bars); // bars need half a slot of room at each end
  const X = i => L + (xs.length === 1 ? iw / 2 : hasBars ? (i + .5) / xs.length * iw : i / (xs.length - 1) * iw), Y = v => opt.inv ? T + (v - lo) / (hi - lo) * ih : T + ih - (v - lo) / (hi - lo) * ih;
  let g = niceTicks(lo, hi).map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--hair)"/><text x="${L - 6}" y="${Y(v) + 4}" fill="var(--faint)" font-size="11" text-anchor="end">${esc(opt.fmt ? opt.fmt(v) : v)}</text>`).join('');
  if (opt.zero) g += `<line x1="${L}" x2="${W - R}" y1="${T + ih}" y2="${T + ih}" stroke="var(--line)"/>`;
  if (opt.xl) { const ev = Math.ceil(xs.length * 30 / iw); xs.forEach((_, i) => { if ((xs.length - 1 - i) % ev === 0) g += `<text x="${X(i)}" y="${H - 4}" fill="var(--faint)" font-size="11" text-anchor="middle">${esc(opt.xl[i])}</text>`; }); }
  else { const nl = W < 520 ? 3 : 5; for (let k = 0; k < nl; k++) { const i = Math.round(k / (nl - 1) * (xs.length - 1)); g += `<text x="${X(i)}" y="${H - 4}" fill="var(--faint)" font-size="11" text-anchor="${k === 0 ? 'start' : k === nl - 1 ? 'end' : 'middle'}">${esc(fd(xs[i], { day: 'numeric', month: 'short' }))}</text>`; } }
  const ends = series.some(s => s.end); // the line's last value sits at the right, so a reference line's name goes to the left
  for (const s of series) {
    if (!s.vals && !isNum(s.flat)) continue; // e.g. a baseline the coach has not set
    if (s.flat != null && isNum(s.flat)) {
      const fy = Y(s.flat);
      if (s.band) g += `<rect x="${L}" y="${fy}" width="${iw}" height="${Math.max(0, T + ih - fy)}" fill="${s.band}" opacity=".13"/>`;
      g += `<line x1="${L}" x2="${W - R}" y1="${fy}" y2="${fy}" stroke="${s.color}" stroke-dasharray="4 4" stroke-width="1.5" opacity=".8"/>`;
      if (s.fl) g += `<text x="${ends ? L + 2 : W - R}" y="${fy - 5}" fill="var(--ink2)" font-size="11.5" font-weight="600" text-anchor="${ends ? 'start' : 'end'}" stroke="var(--solid)" stroke-width="4" paint-order="stroke">${esc(s.fl)}</text>`;
      continue;
    }
    if (s.bars) { const bw = Math.max(1, Math.min(22, iw / xs.length * .72)); s.vals.forEach((v, i) => { if (!isNum(v)) return; g += `<path d="${barPath(X(i) - bw / 2, Math.min(Y(v), T + ih - 2), bw, T + ih)}" fill="${s.bc ? s.bc(v, i) : s.color}"/>`;
      if (s.lab && xs.length <= 14) g += `<text x="${X(i)}" y="${Y(v) - 5}" fill="var(--ink2)" font-size="11.5" font-weight="600" text-anchor="middle" stroke="var(--solid)" stroke-width="4" paint-order="stroke">${esc((s.f || (v => r1(v)))(v))}</text>`; }); continue; }
    if (s.line !== false) {
      let d = '', on = false; s.vals.forEach((v, i) => { if (isNum(v)) { d += `${on ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`; on = true; } else if (s.join === false) on = false; });
      g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.w || 2}" stroke-linejoin="round" stroke-linecap="round" opacity="${s.op || 1}"/>`;
    }
    if (s.dots && s.vals.filter(isNum).length <= 400) s.vals.forEach((v, i) => { if (isNum(v)) g += `<circle cx="${X(i)}" cy="${Y(v)}" r="${s.r || 2.4}" fill="${s.dc ? s.dc(v, i) : s.color}" opacity="${s.dop || 1}"/>`; });
    if (s.end) { let k = s.vals.length - 1; while (k >= 0 && !isNum(s.vals[k])) k--;
      if (k >= 0) { const x = X(k), y = Y(s.vals[k]); g += `<circle cx="${x}" cy="${y}" r="4" fill="${s.color}" stroke="var(--solid)" stroke-width="2"/>${s.end === 'dot' ? '' : `<text x="${x > W - 50 ? x - 2 : x}" y="${y - 9 < 14 ? y + 18 : y - 9}" fill="var(--ink)" stroke="var(--solid)" stroke-width="4" paint-order="stroke" font-size="12" font-weight="700" text-anchor="${x > W - 50 ? 'end' : x < L + 30 ? 'start' : 'middle'}">${esc(s.ef ? s.ef(s.vals[k], k) : (opt.fmt || s.f || (v => `${r1(v)}`))(s.vals[k]))}</text>`}`; } }
  }
  // Where each point is, so a tap on the chart can show its values.
  const vf = s => s.f || (opt.fmt ? opt.fmt : v => `${r1(v)}`);
  HIT = { T, B: T + ih, x: xs.map((_, i) => X(i)), rows: xs.map((d, i) => ({
    t: opt.titles?.[i] ?? fd(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
    dd: opt.dd ? opt.dd[i] : 'day:' + d,
    v: series.map(s => { const v = s.flat != null ? s.flat : s.vals?.[i]; return isNum(v) ? { c: s.color, l: s.l || '', v: vf(s)(v, i), y: s.flat != null ? null : Y(v) } : null; }).filter(Boolean) })) };
  return g;
}
// Bars made of parts (hours by sport, mornings by colour), 2 px apart, the top one rounded. marker: a tick per bar. opt.flat: { v, l } one dashed line over all of them.
function stackSvg(W, H, labels, stacks, marker, opt = {}) {
  const L = 34, R = 8, T = 10, B = 22, iw = W - L - R, ih = H - T - B, fmt = opt.fmt || hh;
  const tot = labels.map((_, i) => stacks.reduce((a, s) => a + (s.vals[i] || 0), 0));
  const hi = Math.max(opt.min || 1, ...tot, ...marker.filter(isNum), opt.flat?.v || 0) * 1.08;
  if (!labels.length) return `<text x="${W / 2}" y="${H / 2}" fill="var(--faint)" text-anchor="middle" font-size="13">No data in this range</text>`;
  const sw = iw / labels.length, bw = Math.max(1, Math.min(22, sw * .72)), y0 = T + ih, Y = v => y0 - v / hi * ih, gap = bw > 5 ? 2 : 0;
  let g = niceTicks(0, hi, opt.ticks || 4).filter(v => v && (!opt.whole || v % 1 === 0)).map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--hair)"/><text x="${L - 6}" y="${Y(v) + 4}" fill="var(--faint)" font-size="11" text-anchor="end">${fmt(v)}</text>`).join('') + `<line x1="${L}" x2="${W - R}" y1="${y0}" y2="${y0}" stroke="var(--line)"/>`;
  const ev = Math.ceil(labels.length * (Math.max(3, ...labels.map(l => String(l).length)) * 6 + 10) / iw);
  labels.forEach((lb, i) => {
    const x = L + i * sw + (sw - bw) / 2, on = stacks.filter(s => s.vals[i]); let y = y0;
    on.forEach((s, j) => { const h = s.vals[i] / hi * ih, top = y - h; g += j === on.length - 1 ? `<path d="${barPath(x, top, bw, y)}" fill="${s.color}"/>` : `<rect x="${x}" y="${top + gap}" width="${bw}" height="${Math.max(1, h - gap)}" fill="${s.color}"/>`; y = top; });
    if (isNum(marker[i])) g += `<line x1="${x - 2}" x2="${x + bw + 2}" y1="${Y(marker[i])}" y2="${Y(marker[i])}" stroke="var(--ink)" stroke-width="2"/>`;
    if ((labels.length - 1 - i) % ev === 0) g += `<text x="${x + bw / 2}" y="${H - 4}" fill="var(--faint)" font-size="11" text-anchor="middle">${esc(lb)}</text>`;
  });
  if (opt.flat) g += `<line x1="${L}" x2="${W - R}" y1="${Y(opt.flat.v)}" y2="${Y(opt.flat.v)}" stroke="var(--ink2)" stroke-dasharray="4 4" stroke-width="1.5" opacity=".8"/><text x="${W - R}" y="${Y(opt.flat.v) - 5}" fill="var(--ink2)" font-size="11.5" font-weight="600" text-anchor="end" stroke="var(--solid)" stroke-width="4" paint-order="stroke">${esc(opt.flat.l)}</text>`;
  HIT = { T, B: y0, x: labels.map((_, i) => L + i * sw + sw / 2), rows: labels.map((lb, i) => ({
    t: opt.titles?.[i] ?? lb, dd: opt.dd?.[i] ?? null,
    v: [...(stacks.length > 1 && !opt.parts ? [{ c: 'var(--ink)', l: 'Total', v: fmt(tot[i]), y: Y(tot[i]) }] : []),
      ...stacks.filter(s => s.vals[i]).map(s => ({ c: s.color, l: s.l || 'Time', v: fmt(s.vals[i]), y: stacks.length > 1 ? null : Y(s.vals[i]) })),
      ...(isNum(marker[i]) ? [{ c: 'var(--faint)', l: 'Target', v: hh(marker[i]), y: null }] : [])] })) };
  return g;
}
// ---------- chart tooltips (tap or drag, like a watch app) ----------
let HIT = null;
function tipAt(el, ev) {
  const h = el._hit; if (!h || !h.x.length || ev.target.closest?.('.tip')) return;
  const box = el.getBoundingClientRect(), px = ev.clientX - box.left, py = ev.clientY - box.top;
  let i = 0, bd = Infinity; h.x.forEach((x, j) => { const d = h.y ? Math.hypot(x - px, h.y[j] - py) : Math.abs(x - px); if (d < bd) { bd = d; i = j; } }); // h.y: a cloud of dots, where the nearest one counts
  if (el._ti === i && el.querySelector('.ov')) return;
  el._ti = i;
  const row = h.rows[i], x = h.x[i], W = el.clientWidth;
  let ov = el.querySelector('.ov'); if (!ov) { ov = document.createElement('div'); ov.className = 'ov'; el.appendChild(ov); }
  ov.innerHTML = `<i class="xl" style="left:${x}px;top:${h.T}px;height:${h.B - h.T}px"></i>${row.v.filter(p => p.y != null).map(p => `<i class="pt" style="left:${x}px;top:${p.y}px;background:${p.c}"></i>`).join('')}
    <div class="tip" style="${x > W / 2 ? `right:${W - x + 10}px` : `left:${x + 10}px`}"><b>${esc(row.t)}</b>${row.v.length ? row.v.map(p => `<div class="r"><i style="background:${p.c}"></i><span>${esc(p.l)}</span><b>${esc(p.v ?? '—')}</b></div>`).join('') : '<div class="nd">No data</div>'}${row.go ? `<button class="tb" data-goweek="${row.go}">Open week ${row.go} ›</button>` : row.nd ? `<button class="tb" data-nday="${row.nd}">Open this day ›</button>` : row.dd ? `<button class="tb"${ddA(row.dd)}>Details ›</button>` : ''}</div>`;
}
const tipHide = el => { el.querySelector('.ov')?.remove(); el._ti = null; };
document.addEventListener('pointerdown', e => { if (!e.target.closest('.fig')) document.querySelectorAll('.fig .ov').forEach(o => tipHide(o.parentNode)); });
const charts = [];
// Average of the last k values that exist, at each point that has a value (smooths week-to-week noise).
const rollAvg = (vals, k = 4) => { const buf = []; return vals.map(v => { if (!isNum(v)) return null; buf.push(v); if (buf.length > k) buf.shift(); return avg(buf); }); };
const lgd = (c, t) => `<span><i style="width:9px;height:9px;border-radius:50%;background:${c}"></i>${t}</span>`;
const lgi = (c, t, dash) => `<span><i style="background:${dash ? `repeating-linear-gradient(90deg,${c} 0 4px,transparent 4px 7px)` : c}"></i>${t}</span>`;

// ---------- form (fitness / fatigue) ----------
// The form advice never argues with this morning: fresh legs on a red day are still a red day.
function formTip(m) { const f = D.daily.find(x => x.date === today())?.readiness_flag; return ['yellow', 'red'].includes(f) && ['steady', 'fresh'].includes(m.state) ? `Your load is fine, but this morning was ${f}. Go easy.` : FSTATE[m.state].tip; }
// Daily load from done sessions (Garmin load, or estimated from time × effort), smoothed into Fitness (42 d) and Fatigue (7 d).
// Form = yesterday's Fitness − yesterday's Fatigue. Everything is computed here from D.sessions; nothing new is stored.
const FSTATE = {
  over: { w: 'Overreaching', c: 'var(--st-over)', tip: 'Rest or go very easy today.', ico: '<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17.5v.5"/>' },
  build: { w: 'Building', c: 'var(--st-build)', tip: 'Keep easy days truly easy.', ico: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>' },
  steady: { w: 'Steady', c: 'var(--st-steady)', tip: 'Good day for a hard session.', ico: '<path d="M4 9h16M4 15h16"/>' },
  fresh: { w: 'Fresh', c: 'var(--st-fresh)', tip: 'Fresh legs. Go hard or race.', ico: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' },
};
const ico = (p, c, s = 22) => `<svg class="ico" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true" style="color:${c}">${p}</svg>`;
const formState = v => !isNum(v) ? null : v < FORM.over ? 'over' : v < FORM.build ? 'build' : v <= FORM.fresh ? 'steady' : 'fresh';
const sgn1 = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v));
const raceDate = () => { const r = D.plan?.race; const d = typeof r === 'string' ? r : r?.date; return pd(d) ? d.slice(0, 10) : null; };
// Load per minute for each sport, learned from my own sessions that have both load and time (last 120 days).
function loadRates() {
  const from = ymd(addD(pd(today()), -120)), out = {}, hr = {};
  for (const sp of SPORTS) {
    const ss = D.sessions.filter(s => s.sport === sp && s.status === 'done' && s.date >= from && isNum(s.actual?.load) && isNum(s.actual?.min) && s.actual.min > 0);
    const m = ss.reduce((a, s) => a + s.actual.min, 0), l = ss.reduce((a, s) => a + s.actual.load, 0);
    out[sp] = ss.length >= 3 && m ? { v: l / m, n: ss.length, own: true } : { v: FORM.loadPerMin[sp] ?? .8, n: ss.length, own: false };
    const h = D.sessions.filter(s => s.sport === sp && s.status === 'done' && s.date >= from && isNum(s.actual?.avg_hr)).map(s => s.actual.avg_hr).sort((a, b) => a - b);
    hr[sp] = h.length >= 3 ? h[Math.floor(h.length / 2)] : null;
  }
  return { lpm: out, medHr: hr };
}
const STR_MIN = 30; // only for the load of a strength session that has no time
// One session's load: Garmin's if present, else time × my load-per-minute × effort (RPE, else HR vs my usual HR).
function sesLoad(s, R) {
  const a = s.actual || (isStrength(s) || isExtra(s) ? {} : null); if (!a) return null;
  if (isNum(a.load)) return { v: a.load, est: false };
  const min = isNum(a.min) && a.min > 0 ? a.min : isStrength(s) ? STR_MIN : extraMin(s) || null; if (!min) return null;
  const r = R.lpm[s.sport]?.v ?? .8, rpe = isNum(a.rpe) ? a.rpe : isNum(s.rpe) ? s.rpe : null, mh = R.medHr[s.sport];
  const f = isNum(rpe) ? Math.max(.3, Math.min(2, rpe / 5)) : isNum(a.avg_hr) && mh ? Math.max(.6, Math.min(1.6, (a.avg_hr / mh) ** 2)) : 1;
  return { v: min * r * f, est: true };
}
let FM = null, FM_KEY = null;
function formModel() {
  const t = today(); if (FM && FM_KEY === D && FM.t === t) return FM;
  const R = loadRates(), done = D.sessions.filter(s => s.status === 'done' && s.date <= t);
  const byDay = {}, estDay = {}; let nEst = 0;
  for (const s of done) { const L = sesLoad(s, R); if (!L) continue; byDay[s.date] = (byDay[s.date] || 0) + L.v; if (L.est) { estDay[s.date] = 1; nEst++; } }
  const first = Object.keys(byDay).sort()[0];
  const m = { t, R, nEst, first, days: [], load: [], est: [], fit: [], fat: [], form: [], fit0: [], fat0: [] }; // fit0, fat0: at the start of the day
  if (!first) return (FM = m, FM_KEY = D, m);
  const kF = 1 - Math.exp(-1 / FORM.fitDays), kA = 1 - Math.exp(-1 / FORM.fatDays);
  // Start both averages at the first two weeks' mean daily load, so the start of the data doesn't read as a big jump in load.
  let seed = 0; for (let i = 0; i < 14; i++) seed += byDay[ymd(addD(pd(first), i))] || 0;
  let c = seed / 14, a = seed / 14;
  for (let d = pd(first); ymd(d) <= t; d = addD(d, 1)) {
    const k = ymd(d), L = byDay[k] || 0;
    m.days.push(k); m.load.push(L); m.est.push(!!estDay[k]); m.form.push(c - a); m.fit0.push(c); m.fat0.push(a); // form uses yesterday's values
    c += (L - c) * kF; a += (L - a) * kA; m.fit.push(c); m.fat.push(a);
  }
  const n = m.days.length, y = n - 2; // y = yesterday
  m.span = n;
  m.now = { fit: y >= 0 ? m.fit[y] : 0, fat: y >= 0 ? m.fat[y] : 0, form: m.form[n - 1] };
  m.ramp = y >= 7 ? m.fit[y] - m.fit[y - 7] : null;
  m.state = n >= FORM.minDays ? formState(m.now.form) : null;
  m.proj = projectForm(m, R);
  FM = m; FM_KEY = D; return m;
}
// Forward to race day: planned sessions where the coach has them, else the week's slot minutes spread over 7 days.
function projectForm(m, R) {
  const rd = raceDate(), t = today(); if (!rd || rd <= t || !m.days.length) return null;
  const kF = 1 - Math.exp(-1 / FORM.fitDays), kA = 1 - Math.exp(-1 / FORM.fatDays);
  let c = m.fit[m.fit.length - 1], a = m.fat[m.fat.length - 1];
  const planned = {}; for (const s of D.sessions) if (s.status === 'planned' && s.date > t && s.date <= rd && (isNum(s.planned_min) || isStrength(s))) planned[s.date] = (planned[s.date] || 0) + (s.planned_min ?? STR_MIN) * (R.lpm[s.sport]?.v ?? .8);
  const hasSes = w => D.sessions.some(s => s.date >= w.start && s.date <= w.end && s.date > t);
  const out = { days: [], fit0: [], fat0: [], form: [], fromWeeks: 0 };
  for (let d = addD(pd(t), 1); ymd(d) <= rd; d = addD(d, 1)) {
    const k = ymd(d); let L = planned[k] || 0;
    if (!planned[k]) { const w = D.weeks.find(x => x.start <= k && k <= x.end); if (w && !hasSes(w)) { const sm = w.slot_minutes && typeof w.slot_minutes === 'object' ? w.slot_minutes : null;
      L = sm ? Object.entries(sm).reduce((x, [kk, mm]) => x + (isNum(mm) ? mm * (R.lpm[slotSport(kk)]?.v ?? .8) : 0), 0) / 7 : isNum(w.target_hours) ? w.target_hours * 60 * .8 / 7 : 0; if (L) out.fromWeeks++; } }
    out.days.push(k); out.form.push(c - a); out.fit0.push(c); out.fat0.push(a); c += (L - c) * kF; a += (L - a) * kA;
  }
  out.race = out.form[out.form.length - 1]; out.state = formState(out.race); out.date = rd;
  out.days2 = Math.round((pd(rd) - pd(t)) / 864e5);
  return out;
}
const raceLine = p => !p ? '' : p.state === 'fresh' ? 'On track to be fresh on race day.' : p.state === 'steady' ? 'Race day looks steady. Taper a little more?' : 'Plan more taper before race day.';
// The verdict block, shared by Today and Progress.
const formAria = m => !m.state ? 'Form: not enough training yet to read.' : `Form: ${FSTATE[m.state].w}. ${formTip(m)}${isNum(m.ramp) && m.ramp > FORM.rampWarn ? ' Load rising fast.' : ''} Tap for details.`;
let FCID = 0;
// Smooth line through points (Catmull-Rom as cubic Béziers).
function smoothPath(p) {
  if (!p.length) return ''; const f = v => v.toFixed(1);
  let d = `M${f(p[0][0])},${f(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${f(b[0] + (c[0] - a[0]) / 6)},${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)},${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])},${f(c[1])}`; }
  return d;
}
// Fitness and Fatigue lines, Form shaded around zero (green above, blue below). Direct labels at the right end.
// fut (optional): index from which the lines are a projection (drawn dashed).
function formSvg(W, H, xs, fit, fat, form, fut) {
  const L = 6, R = 84, T = 12, B = 22, iw = W - L - R, ih = H - T - B, n = xs.length;
  const all = [...fit, ...fat, ...form, 0].filter(isNum); if (n < 2 || all.length < 3) return `<text x="${W / 2}" y="${H / 2}" fill="var(--mute)" text-anchor="middle" font-size="14">Not enough data in this range</text>`;
  const lo = Math.min(...all) - 4, hi = Math.max(...all) + 4;
  const X = i => L + i / (n - 1) * iw, Y = v => T + ih - (v - lo) / (hi - lo) * ih, y0 = Y(0);
  const pts = v => v.map((x, i) => isNum(x) ? [X(i), Y(x)] : null).filter(Boolean);
  const cut = isNum(fut) ? fut : n;
  const seg = (v, a, b) => smoothPath(pts(v.map((x, i) => i >= a && i <= b ? x : null)));
  const id = 'fc' + (++FCID);
  const fp = pts(form); const area = fp.length ? `${smoothPath(fp)}L${fp[fp.length - 1][0].toFixed(1)},${y0}L${fp[0][0].toFixed(1)},${y0}Z` : '';
  let g = `<defs><clipPath id="${id}a"><rect x="0" y="0" width="${W}" height="${y0}"/></clipPath><clipPath id="${id}b"><rect x="0" y="${y0}" width="${W}" height="${H}"/></clipPath></defs>`;
  g += `<path d="${area}" fill="var(--st-fresh)" opacity=".22" clip-path="url(#${id}a)"/><path d="${area}" fill="var(--st-build)" opacity=".22" clip-path="url(#${id}b)"/>`;
  g += `<line x1="${L}" x2="${L + iw}" y1="${y0}" y2="${y0}" stroke="var(--line)"/>`;
  for (const [v, col, w] of [[fat, 'var(--st-tired)', 2], [fit, 'var(--st-build)', 2.5]]) {
    g += `<path d="${seg(v, 0, cut - 1)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
    if (cut < n) g += `<path d="${seg(v, cut - 1, n - 1)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-dasharray="3 5" stroke-linecap="round" opacity=".85"/>`;
  }
  if (cut < n) g += `<line x1="${X(cut - 1)}" x2="${X(cut - 1)}" y1="${T}" y2="${T + ih}" stroke="var(--mute)" stroke-dasharray="2 4"/><text x="${X(cut - 1) + 4}" y="${T + 4}" fill="var(--mute)" font-size="13">Plan →</text>`;
  // direct labels, nudged apart so they never overlap
  const lab = [['Fitness', fit, 'var(--st-build)'], ['Fatigue', fat, 'var(--st-tired)'], ['Form', form, 'var(--ink)']].map(([t, v, c]) => { let k = v.length - 1; while (k >= 0 && !isNum(v[k])) k--; return k < 0 ? null : { t: `${t} ${t === 'Form' ? sgn1(v[k]) : Math.round(v[k])}`, y: Y(v[k]), c }; }).filter(Boolean).sort((a, b) => a.y - b.y);
  for (let i = 1; i < lab.length; i++) if (lab[i].y - lab[i - 1].y < 16) lab[i].y = lab[i - 1].y + 16;
  const over = lab.length ? lab[lab.length - 1].y - (T + ih) : 0; if (over > 0) lab.forEach(l => l.y -= over);
  g += lab.map(l => `<circle cx="${L + iw + 10}" cy="${l.y}" r="4" fill="${l.c}"/><text x="${L + iw + 18}" y="${l.y + 4.5}" fill="var(--ink2)" font-size="13" font-weight="600">${esc(l.t)}</text>`).join('');
  for (const i of [0, Math.round((n - 1) / 2), n - 1]) g += `<text x="${X(i)}" y="${H - 4}" fill="var(--mute)" font-size="13" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${esc(fd(xs[i], { day: 'numeric', month: 'short' }))}</text>`;
  HIT = { T, B: T + ih, x: xs.map((_, i) => X(i)), rows: xs.map((d, i) => ({ t: fd(d, { weekday: 'short', day: 'numeric', month: 'short' }) + (i >= cut ? ' · planned' : ''), dd: 'fit',
    v: [isNum(fit[i]) && { c: 'var(--st-build)', l: 'Fitness', v: Math.round(fit[i]), y: Y(fit[i]) }, isNum(fat[i]) && { c: 'var(--st-tired)', l: 'Fatigue', v: Math.round(fat[i]), y: Y(fat[i]) }, isNum(form[i]) && { c: 'var(--ink)', l: 'Form', v: sgn1(form[i]), y: null }].filter(Boolean) })) };
  return g;
}
function formChartAria(m, a) {
  const i0 = m.days.indexOf(a), k = m.days.length - 1; if (k < 1) return 'Fitness and fatigue chart.';
  const df = m.fit0[k] - m.fit0[Math.max(0, i0)];
  return `Fitness ${Math.abs(df) < 1 ? 'held steady' : df > 0 ? `rose by ${Math.round(df)}` : `fell by ${Math.round(-df)}`} in this range; form is now ${m.state ? FSTATE[m.state].w.toLowerCase() : 'not yet readable'}.`;
}
function formTrendsCard(from, t) {
  const m = formModel(); if (!m.days.length) return '';
  const a = from > m.first ? from : m.first, i0 = Math.max(0, m.days.indexOf(a));
  const xs = m.days.slice(i0), sl = v => v.slice(i0);
  charts.push(['cForm', (W, H) => formSvg(W, H, xs, sl(m.fit0), sl(m.fat0), sl(m.form))]);
  const S = m.state && FSTATE[m.state], df = m.days.length > 28 ? Math.round(m.fit0[m.fit0.length - 1] - m.fit0[m.fit0.length - 29]) : 0, race = m.proj && m.proj.days2 <= FORM.raceLineDays;
  return `<section class="card trd"${ddA('fit')} aria-label="${esc(formAria(m))}"><h3>Form<i aria-hidden="true">›</i></h3>${S ? `<p class="trv"><span>${ico(S.ico, S.c, 26)}<b style="color:${S.c}">${S.w}</b></span>${m.days.length > 28 ? `<em class="${df > 0 ? 'up' : 'eq'}">${df ? `fitness ${sgn1(df)} in 4 weeks` : 'fitness steady'}</em>` : ''}</p>` : ''}
    <p class="trs">${S ? esc(formTip(m)) : 'Needs two weeks of training to read.'}${isNum(m.ramp) && m.ramp > FORM.rampWarn ? ' Load is rising fast, so plan an easy day.' : ''}${race ? ` ${raceLine(m.proj)}` : ''}</p>
    <div class="fig" id="cForm"><svg role="img" aria-label="${esc(formChartAria(m, a))}"></svg></div></section>`;
}
function ddForm() {
  const m = formModel(); if (!m.days.length) return ddH('Form') + '<div class="empty">No training load yet.</div>';
  const S = m.state ? FSTATE[m.state] : null, p = m.proj;
  const rows = [['fresh', `above ${sgn1(FORM.fresh)}`], ['steady', `${sgn1(FORM.build)} to ${sgn1(FORM.fresh)}`], ['build', `${sgn1(FORM.over)} to ${sgn1(FORM.build)}`], ['over', `below ${sgn1(FORM.over)}`]];
  const rates = SPORTS.filter(sp => m.R.lpm[sp].own).map(sp => `${SPORT_NAME[sp]} ${Math.round(m.R.lpm[sp].v * 60)}`).join(' · ');
  let h = ddH('Form', 'How fresh you are, from your training load');
  h += S ? `<div class="fmh" style="margin:6px 0 2px">${ico(S.ico, S.c, 28)}<b style="color:${S.c}">${S.w}</b></div><p class="fmt">${formTip(m)}</p>` : `<p class="fmt">Needs ${FORM.minDays} days of training to read. You have ${m.span}.</p>`;
  h += '<div class="wrapst">' + sts([st('Fitness', `${Math.round(m.now.fit)}`, null, 'Your 6-week average load'), st('Fatigue', `${Math.round(m.now.fat)}`, null, 'Your 1-week average load'), st('Form', sgn1(m.now.form), null, 'Fitness minus fatigue, as of yesterday'),
    st('Ramp', isNum(m.ramp) ? `${sgn1(m.ramp)} / week` : null, null, isNum(m.ramp) && m.ramp > FORM.rampWarn ? `<span style="color:var(--st-tired)">Faster than the safe +${FORM.rampWarn}</span>` : `How fast fitness grows. Safe up to +${FORM.rampWarn}`)]) + '</div>';
  h += h3('How to read it') + rows.map(([k, r]) => `<div class="mini">${ico(FSTATE[k].ico, FSTATE[k].c, 20)}<b style="color:${FSTATE[k].c};min-width:108px">${FSTATE[k].w}</b><span class="sub">${r}</span></div>`).join('')
    + `<p class="sub" style="margin-top:8px">Hard training lowers form for a while. That is how fitness is built. Form above zero means you have absorbed it.</p>`;
  if (p) {
    const back = Math.max(0, m.days.length - 43), xs = m.days.slice(back).concat(p.days), cut = m.days.length - back;
    ddCharts.push(['ddcForm', (W, H) => formSvg(W, H, xs, m.fit0.slice(back).concat(p.fit0), m.fat0.slice(back).concat(p.fat0), m.form.slice(back).concat(p.form), cut)]);
    const PS = FSTATE[p.state];
    h += h3(`Race day · ${esc(fd(p.date, { day: 'numeric', month: 'short', year: 'numeric' }))}`)
      + `<div class="mini">${ico(PS.ico, PS.c, 20)}<b style="color:${PS.c}">${PS.w}</b><span class="sub">projected form ${sgn1(p.race)}</span></div><p class="fmt" style="margin:2px 0 6px">${raceLine(p)}</p>`
      + `<div class="fig" id="ddcForm" style="height:200px"><svg role="img" aria-label="${esc(`Projected form on race day: ${sgn1(p.race)}, ${PS.w.toLowerCase()}.`)}"></svg></div>`
      + `<p class="sub">Dashed = projection from the plan: planned sessions first, then each week's target minutes. Aim for form between +5 and +25 on race day.</p>`;
  }
  h += h3('Based on') + `<p class="sub">${m.span} days of training since ${esc(fd(m.first, { day: 'numeric', month: 'short', year: 'numeric' }))}${m.span < FORM.fitDays ? '. Fitness is still settling: it needs about 6 weeks of data' : ''}.<br>`
    + `${m.nEst ? `${m.nEst} session${m.nEst > 1 ? 's' : ''} had no Garmin load and ${m.nEst > 1 ? 'were' : 'was'} estimated from time and effort.<br>` : ''}`
    + `${rates ? `Load per hour from your sessions: ${esc(rates)}.` : 'Load per hour uses default values until you have more sessions.'}</p>`;
  return h;
}

// ---------- race-time prediction ----------
// From my own recent sessions (see RACE_MODEL at the top). Needs swims, rides with power + an FTP, and runs; otherwise says what's missing.
function ftpAt(d) {
  const Z = Coach.zonesAt(D, 'bike', d), w = Z.ftp ?? D.zones?.bike?.ftp_w; if (!isNum(w)) return null;
  return Z.test ? { w, src: `FTP test ${fd(Z.test.date, { day: 'numeric', month: 'short' })}` } : { w, src: 'the coach\'s FTP estimate', est: true }; // no test yet: the coach's estimate
}
// Speed on a flat road without wind for a power, km/h: the speed at which air and tyres take all of it.
function flatKmh(w, cda) {
  const B = RACE_MODEL.bike; let lo = 0, hi = 25; for (let i = 0; i < 40; i++) { const v = (lo + hi) / 2; if (.5 * B.air * cda * v ** 3 + B.crr * B.kg * 9.81 * v < w * B.chain) lo = v; else hi = v; } return lo * 3.6;
}
// How fast a power is on the road. Only rides on the road can tell: the km/h of a trainer is not a road speed. i: 0 optimistic, 1 conservative.
function rideKmh(d) {
  const M = RACE_MODEL, B = M.bike, from = ymd(addD(pd(d), -M.weeksBack * 7)), L = D.sessions.filter(s => s.sport === 'bike' && s.status === 'done' && s.date > from && s.date <= d && isOutdoor(s) && !Coach.trail(s) && s.actual?.min >= B.minMin && s.actual.km > 0 && s.actual.avg_power > 0);
  const k = L.length >= B.minRides ? median(L.map(s => (s.actual.km / (s.actual.min / 60)) / Math.cbrt(s.actual.avg_power))) : null;
  return { n: k ? L.length : 0, at: (w, i) => k ? k * Math.cbrt(w) : flatKmh(w, B.cda[0] + (B.cda[1] - B.cda[0]) * i) };
}
function predictAt(d) {
  const M = RACE_MODEL, from = ymd(addD(pd(d), -M.weeksBack * 7));
  const done = sp => D.sessions.filter(s => s.sport === sp && s.status === 'done' && s.date > from && s.date <= d && s.actual && isNum(s.actual.min) && isNum(s.actual.km) && s.actual.km > 0);
  const out = { legs: {}, missing: [] };
  // swim: steady pace per 100 m
  const sw = done('swim').filter(s => !isQ(s) && s.actual.min >= M.swim.minMin), css = D.zones?.swim?.css_s_per_100;
  const swBase = sw.length >= M.swim.minSwims ? sw.reduce((a, s) => a + s.actual.min * 60, 0) / sw.reduce((a, s) => a + s.actual.km * 10, 0) : isNum(css) ? css * M.swim.cssToSteady : null;
  if (isNum(swBase)) out.legs.swim = { base: swBase, lo: RACE_KM.swim * 10 * swBase * (1 + M.swim.slower[0]) / 60, hi: RACE_KM.swim * 10 * swBase * (1 + M.swim.slower[1]) / 60, n: sw.length, src: sw.length >= M.swim.minSwims ? `${sw.length} steady swims` : 'your CSS' };
  else out.missing.push('swim');
  // bike: target power from FTP, and how fast that is on the road
  const ftp = ftpAt(d), R = rideKmh(d);
  if (ftp) { const P = M.bike.ftpFrac.map(f => f * ftp.w), v = P.map(R.at); out.legs.bike = { ftp, P, v, lo: RACE_KM.bike / v[0] * 60, hi: RACE_KM.bike / v[1] * 60, n: R.n }; }
  else out.missing.push('ftp');
  // run: longest recent easy runs, plus Ironman fade
  const rn = done('run').filter(s => !isQ(s) && s.actual.min >= M.run.minMin).sort((a, b) => b.actual.km - a.actual.km).slice(0, M.run.longest);
  if (rn.length >= M.run.minRuns) { const pace = rn.reduce((a, s) => a + s.actual.min * 60, 0) / rn.reduce((a, s) => a + s.actual.km, 0), hr = avg(rn.map(s => s.actual.avg_hr));
    out.legs.run = { pace, hr, lo: RACE_KM.run * pace * (1 + M.run.fade[0]) / 60, hi: RACE_KM.run * pace * (1 + M.run.fade[1]) / 60, n: rn.length }; }
  else out.missing.push('run');
  out.ok = !out.missing.length;
  if (out.ok) { const L = out.legs; out.lo = L.swim.lo + L.bike.lo + L.run.lo + M.t1 + M.t2; out.hi = L.swim.hi + L.bike.hi + L.run.hi + M.t1 + M.t2; out.mid = (out.lo + out.hi) / 2; }
  return out;
}
const MISSING_TXT = { ftp: 'Do an FTP test to unlock this.', swim: 'Needs a couple of recent swims.', run: 'Needs a few runs of 30+ minutes.' };
const roundTo = (m, k) => Math.round(m / k) * k;
// The predicted day as one bar: swim, change, ride, change, run.
const legsBar = p => { const M = RACE_MODEL, m = k => (p.legs[k].lo + p.legs[k].hi) / 2; return `<div class="lgb" aria-hidden="true">${[['swim', m('swim')], ['', M.t1], ['bike', m('bike')], ['', M.t2], ['run', m('run')]].map(([k, v]) => `<i style="flex:${v.toFixed(1)};background:${k ? sc(k) : 'rgba(255,255,255,.3)'}"></i>`).join('')}</div>${figBox(['swim', 'bike', 'run'].map(k => ({ v: hm(roundTo(m(k), 5)), l: { swim: 'swim', bike: 'ride', run: 'run' }[k] })), 3)}`; };
function predCard() {
  const t = today(), p = predictAt(t), head = `<section class="card trd"${ddA('pred')}><h3>Predicted Ironman time<i aria-hidden="true">›</i></h3>`;
  if (!p.ok) return `${head}<p class="trs"><b>Not enough data to predict yet.</b> ${MISSING_TXT[p.missing[0]]}</p></section>`;
  const q = predictAt(ymd(addD(pd(t), -28))), dm = q.ok ? Math.round(p.mid - q.mid) : null, rg = x => hm(roundTo(x, RACE_MODEL.roundTo));
  return `${head}<p class="trv"><span><b class="xl">~${rg(p.mid)}</b></span>${dm == null ? '' : `<em class="${Math.abs(dm) < 3 ? 'eq' : dm < 0 ? 'up' : 'wn'}">${Math.abs(dm) < 3 ? 'same as last month' : `${Math.abs(dm)} min ${dm < 0 ? 'faster' : 'slower'} than last month`}</em>`}</p><p class="trs">Between ${rg(p.lo)} and ${rg(p.hi)}: the speed you have now, once the distance is in your legs.${p.legs.bike.ftp.est ? ' Rough until your FTP test.' : ''}</p>${legsBar(p)}</section>`;
}
function ddPred() {
  const t = today(), p = predictAt(t), M = RACE_MODEL, rd = raceDate();
  let h = ddH('Race prediction', rd ? `${esc(D.plan?.race?.name || 'Race')} · ${esc(fd(rd, { day: 'numeric', month: 'long', year: 'numeric' }))}` : 'Full Ironman distance');
  const rg = (a, b) => `${hm(Math.round(a))}–${hm(Math.round(b))}`;
  if (p.ok) h += `<div class="prt" style="margin-top:4px">~${hm(roundTo(p.mid, M.roundTo))}</div><p class="sub" style="margin:0 0 8px">Between ${rg(p.lo, p.hi).replace('–', ' and ')}. Your speed of the last ${M.weeksBack} weeks over the full distance. The endurance for it is what the plan builds.</p>`;
  else h += `<p class="fmt">Not enough data to predict yet.</p>`;
  const L = p.legs, leg = (name, x, what, need) => `<div class="prl"><b>${name}</b>${x ? `<span class="prv">${hm(Math.round((x.lo + x.hi) / 2))}</span><span class="sub">${what}</span>` : `<span class="sub">${need}</span>`}</div>`;
  h += h3('Leg by leg')
    + leg('Swim 3.8 km', L.swim, L.swim ? `${mss(L.swim.base)} /100 m in the pool, slower in open water` : '', MISSING_TXT.swim)
    + `<div class="prl"><b>Transition 1</b><span class="prv">${hm(M.t1)}</span></div>`
    + leg('Bike 180 km', L.bike, L.bike ? `${Math.round(L.bike.P[1])}–${Math.round(L.bike.P[0])} W, ${r1(L.bike.v[1])}–${r1(L.bike.v[0])} km/h` : '', MISSING_TXT.ftp)
    + `<div class="prl"><b>Transition 2</b><span class="prv">${hm(M.t2)}</span></div>`
    + leg('Run 42.2 km', L.run, L.run ? `${mss(L.run.pace * (1 + M.run.fade[0]))}–${mss(L.run.pace * (1 + M.run.fade[1]))} /km` : '', MISSING_TXT.run);
  h += h3('Based on') + `<p class="sub">${[L.swim && `Swim: ${L.swim.src}, ${mss(L.swim.base)}/100 m.`, L.bike && `Bike: ${L.bike.ftp.src} (${L.bike.ftp.w} W)${L.bike.n ? ` and the speed of ${L.bike.n} rides on the road` : '. The speed is worked out for a flat road, because a trainer’s km/h is not a road speed'}.`, L.run && `Run: your ${L.run.n} longest easy runs, ${mss(L.run.pace)} /km${isNum(L.run.hr) ? ` at ${Math.round(L.run.hr)} bpm` : ''}.`].filter(Boolean).join('<br>') || 'No recent sessions yet.'}<br>Last ${M.weeksBack} weeks only.</p>`;
  h += h3('Assumptions') + `<p class="sub">Swim ${Math.round(M.swim.slower[0] * 100)}–${Math.round(M.swim.slower[1] * 100)}% slower in open water. Bike at ${Math.round(M.bike.ftpFrac[1] * 100)}–${Math.round(M.bike.ftpFrac[0] * 100)}% of FTP${L.bike?.n ? '' : `, rider and bike ${M.bike.kg} kg, from aero bars to hands on the hoods`}. Run ${Math.round(M.run.fade[0] * 100)}–${Math.round(M.run.fade[1] * 100)}% slower than your long-run pace. Transitions ${M.t1} + ${M.t2} min. Flat course, normal weather.</p>`;
  return h;
}

// ---------- heat ----------
// Weather per session: Garmin fields first (actual.temp_c / avg_temperature / feels_like_c / humidity_pct), else hourly
// Open-Meteo data at the middle of the session, cached per day in localStorage. Offline or blocked: no chip, no error.
const LOC = Object.assign({ lat: 32.08, lon: 34.78, name: 'Tel Aviv' }, window.IRONMAN_LOCATION || {});
const WX = {}, WXK = d => `im_wx:${LOC.lat},${LOC.lon}:${d}`;
let wxBusy = false, wxFail = 0, wxAt = 0; const wxTried = new Set(); // the last time nobody answered, and the last forecast
// The watch says where a session was done. Before that, and without it: rides are on the indoor trainer unless the title or the coach's text says otherwise, runs are outside unless they were on a treadmill.
const isOutdoor = Notes.outdoor;
function garminWx(s) {
  const a = s.actual || {}, t = [a.temp_c, a.avg_temperature, a.temperature, a.temp].find(isNum);
  if (!isNum(t)) return null;
  const h = [a.humidity_pct, a.humidity].find(isNum), f = [a.feels_like_c, a.apparent_temp_c].find(isNum);
  return { t, h: h ?? null, a: f ?? t, src: 'From your Garmin' };
}
function wxFor(s) {
  const g = garminWx(s); if (g) return g;
  if (!isOutdoor(s)) return null;
  const w = WX[s.date] || (() => { try { const c = localStorage.getItem(WXK(s.date)); return c ? (WX[s.date] = JSON.parse(c)) : null; } catch { return null; } })();
  if (!w) return null;
  const [hh0, mm0] = String(s.start || '12:00').split(':').map(Number), dur = isNum(s.actual?.min) ? s.actual.min : s.now?.min || (isNum(s.planned_min) ? s.planned_min : 60);
  const k = Math.max(0, Math.min(23, Math.round(((hh0 || 0) * 60 + (mm0 || 0) + dur / 2) / 60)));
  return isNum(w.a?.[k]) ? { t: w.t[k], h: w.h[k], a: w.a[k], hour: k, src: `Open-Meteo, ${LOC.name}` } : null;
}
// Rain and wind while a session ahead lasts, as the forecast has them, and the nearest hour of that day on which it would stay dry.
const wetFor = s => isOff(s) ? null : Notes.wet(s, WX[s.date], today(), nowMin());
const RAIN = '<path d="M7 15.5a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.6 1.2 3.5 3.5 0 0 1-.2 6.8M8.5 18l-.8 2.5M12.5 17l-1.1 3.5M16.5 18l-.8 2.5"/>', WIND = '<path d="M3 9h10.5a2.5 2.5 0 1 0-2.4-3.2M3 13h15a2.5 2.5 0 1 1-2.4 3.2M3 17h7"/>';
const wetSay = s => Notes.wetSay(s, wetFor(s));
const wetLine = s => { const q = wetFor(s); return q ? `<p class="wet">${ico(q.rain ? RAIN : WIND, 'var(--swim)', 20)}<span>${esc(wetSay(s))}</span></p>` : ''; };
// Fetch whatever outdoor session days are missing: one request for the last ~3 months + next week, one for older days. A forecast is good for two hours. When nobody answers, a quarter of an hour passes before the next try.
async function ensureWx() {
  if (wxBusy || !D || Date.now() - wxFail < 9e5) return;
  const t = today(), lo90 = ymd(addD(pd(t), -90)), hi = ymd(addD(pd(t), 7)), lo = ymd(addD(pd(t), -365)), stale = wxAt && Date.now() - wxAt > 72e5;
  const need = [...new Set(D.sessions.filter(s => s.date >= lo && s.date <= hi && isOutdoor(s) && !garminWx(s) && ((stale && s.date >= t) || (!wxTried.has(s.date) && !wxFor(s)))).map(s => s.date))];
  if (!need.length) return;
  need.forEach(d => wxTried.add(d)); wxBusy = true;
  const base = `latitude=${LOC.lat}&longitude=${LOC.lon}&hourly=temperature_2m,relative_humidity_2m,apparent_temperature&timezone=auto`;
  const reqs = [];
  if (need.some(d => d >= lo90)) reqs.push(`https://api.open-meteo.com/v1/forecast?${base.replace('&timezone', ',precipitation_probability,precipitation,wind_speed_10m&timezone')}&past_days=92&forecast_days=8`);
  const old = need.filter(d => d < lo90).sort(); if (old.length) reqs.push(`https://archive-api.open-meteo.com/v1/archive?${base}&start_date=${old[0]}&end_date=${old[old.length - 1]}`);
  let got = 0;
  for (const u of reqs) {
    try {
      const j = await (await fetch(u)).json(), H = j.hourly; if (!H?.time) continue;
      const by = {};
      H.time.forEach((ts, i) => { const d = ts.slice(0, 10); (by[d] ??= { t: [], h: [], a: [], ...(d >= t && H.precipitation ? { p: [], r: [], w: [] } : {}) }); by[d].t.push(H.temperature_2m[i]); by[d].h.push(H.relative_humidity_2m[i]); by[d].a.push(H.apparent_temperature[i]); if (by[d].p) { by[d].p.push(H.precipitation_probability?.[i] ?? 0); by[d].r.push(H.precipitation[i] || 0); by[d].w.push(H.wind_speed_10m?.[i] || 0); } });
      if (u.includes('forecast?')) wxAt = Date.now();
      for (const [d, w] of Object.entries(by)) { if (!w.a.some(isNum)) continue; WX[d] = w; got++; if (d < t && need.includes(d)) try { localStorage.setItem(WXK(d), JSON.stringify(w)); } catch {} }
    } catch { wxFail = Date.now(); need.forEach(d => wxTried.delete(d)); }
  }
  wxBusy = false;
  if (got) redraw(); else wxFail = Date.now();
}
// My usual HR / pace for that sport on cooler days (last 90 days, easy sessions).
const usual = (s, k) => median(D.sessions.filter(o => o !== s && o.sport === s.sport && o.status === 'done' && !isQ(o) && o.actual && okAct(o.actual, 15) && o.date >= ymd(addD(pd(s.date), -90)) && o.date <= s.date && !((wxFor(o)?.a ?? 0) >= HEAT.hot)).map(o => k === 'hr' ? o.actual.avg_hr : paceOf(o)));
// "Hot day" line: only when it was hot and HR was up (or pace down) against my usual for that sport.
function heatNote(s, w) {
  if (!w || w.a < HEAT.hot || s.status !== 'done' || !s.actual) return '';
  const hr = s.actual.avg_hr, uh = usual(s, 'hr');
  if (isNum(hr) && isNum(uh) && hr >= uh + HEAT.hrUp) return 'Hot day — higher HR is expected.';
  const p = paceOf(s), up = usual(s, 'pace');
  if (isNum(p) && isNum(up) && (s.sport === 'bike' ? p <= up * (1 - HEAT.paceDown) : p >= up * (1 + HEAT.paceDown))) return 'Hot day — slower pace is expected.';
  return '';
}
const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
const THERMO = '<path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4 4 0 1 1-4 0z"/>';
function wxChip(s) {
  const w = wxFor(s); if (!w) return '';
  const hot = w.a >= HEAT.hot, v = Math.round(w.a);
  return `<span class="wx${hot ? ' hot' : ''}" role="img" aria-label="${s.status === 'done' ? 'Felt like' : 'Forecast feels like'} ${v} degrees${hot ? ', hot' : ''}">${ico(hot ? SUN : THERMO, hot ? 'var(--st-tired)' : 'var(--mute)', 16)}${v}°</span>`;
}
function wxBlock(s) {
  const w = wxFor(s); if (!w) return '';
  const n = heatNote(s, w);
  return h3('Weather') + figBox([{ v: `${Math.round(w.t)}°C`, l: 'temperature' }, { v: `${Math.round(w.a)}°C`, l: 'feels like', d: w.a >= HEAT.hot ? 'hot' : '' }, ...(isNum(w.h) ? [{ v: `${Math.round(w.h)}%`, l: 'humidity' }] : [])], 3) + wetLine(s)
    + `<p class="lpm">${n ? `${esc(n)} Heat raises heart rate for the same effort. ` : ''}${esc(w.src)}${isNum(w.hour) ? `, around ${String(w.hour).padStart(2, '0')}:00` : ''}.</p>`;
}
// Trends drill-down: easy-run HR against feels-like temperature, with a fitted line.
function heatPts() {
  return D.sessions.filter(s => s.sport === 'run' && s.status === 'done' && !isQ(s) && s.actual && okAct(s.actual, 15)).map(s => { const w = wxFor(s); return w ? { x: w.a, y: s.actual.avg_hr, s } : null; }).filter(Boolean);
}
function fitLine(p) { const n = p.length; if (n < 2) return null; const mx = avg(p.map(q => q.x)), my = avg(p.map(q => q.y)); let a = 0, b = 0; for (const q of p) { a += (q.x - mx) * (q.y - my); b += (q.x - mx) ** 2; } return b ? { k: a / b, c: my - a / b * mx } : null; }
function heatSvg(W, H, p, f) {
  const L = 34, R = 10, T = 10, B = 24, iw = W - L - R, ih = H - T - B;
  const xs = p.map(q => q.x).concat(HEAT.hot), ys = p.map(q => q.y);
  const x0 = Math.floor(Math.min(...xs) / 5) * 5, x1 = Math.ceil(Math.max(...xs) / 5) * 5, y0 = Math.min(...ys) - 4, y1 = Math.max(...ys) + 4;
  const X = v => L + (v - x0) / (x1 - x0 || 1) * iw, Y = v => T + ih - (v - y0) / (y1 - y0 || 1) * ih;
  let g = niceTicks(y0, y1, 3).map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${Y(v) + 4}" fill="var(--mute)" font-size="13" text-anchor="end">${v}</text>`).join('');
  for (let v = x0; v <= x1; v += 5) g += `<text x="${X(v)}" y="${H - 6}" fill="var(--mute)" font-size="13" text-anchor="middle">${v}°</text>`;
  g += `<line x1="${X(HEAT.hot)}" x2="${X(HEAT.hot)}" y1="${T}" y2="${T + ih}" stroke="var(--st-tired)" stroke-dasharray="3 4"/><text x="${X(HEAT.hot) + 4}" y="${T + 10}" fill="var(--st-tired)" font-size="13">Hot</text>`;
  if (f) g += `<line x1="${X(x0)}" x2="${X(x1)}" y1="${Y(f.c + f.k * x0)}" y2="${Y(f.c + f.k * x1)}" stroke="var(--run)" stroke-width="2" opacity=".8"/>`;
  g += p.map(q => `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="4" fill="${q.x >= HEAT.hot ? 'var(--st-tired)' : 'var(--run)'}" opacity=".85"/>`).join('');
  return g;
}
function ddHeat() {
  const p = heatPts(), f = p.length >= 6 ? fitLine(p) : null;
  const take = !f ? `Not enough easy runs with weather yet (${p.length} of 6).` : Math.abs(f.k) < .3 ? 'Heat has barely changed your easy-run heart rate.' : `Your easy-run heart rate rises about ${r1(Math.abs(f.k))} bpm for each degree hotter.`;
  let h = ddH('Heat', 'Easy runs: heart rate vs feels-like temperature') + `<p class="fmt" style="margin:4px 0 8px">${esc(take)}</p>`;
  if (p.length >= 2) { ddCharts.push(['ddcHeat', (W, H) => heatSvg(W, H, p, f)]); h += `<div class="fig" id="ddcHeat" style="height:220px"><svg role="img" aria-label="${esc(take)}"></svg></div>`; }
  h += `<p class="sub">Each dot is one easy run. Amber = hot (feels like ${HEAT.hot}°C or more). On hot days, slow down to keep the same heart rate, and drink more.</p>`
    + h3('Based on') + `<p class="sub">Temperature from your Garmin when it has it, otherwise from Open-Meteo for ${esc(LOC.name)} at the time of the run.</p>`;
  return h;
}

// ---------- sleep vs easy heart rate ----------
// Each easy session's HR is compared with my usual HR for that sport (median, last 120 days), so runs and rides can be pooled.
// The night before = sleep_hours of that day's Garmin entry. Hot sessions are left out so heat does not blur the answer.
const SLEEP = { short: 7, minEach: 8, days: 120, flat: 2 };
function sleepModel() {
  const t = today(), from = ymd(addD(pd(t), -SLEEP.days)), byDate = {};
  for (const x of D.daily) if (isNum(x.sleep_hours)) byDate[x.date] = x.sleep_hours;
  const easy = D.sessions.filter(s => (s.sport === 'run' || s.sport === 'bike') && s.status === 'done' && s.date >= from && s.date <= t && !isQ(s) && s.actual && okAct(s.actual, 15) && !((wxFor(s)?.a ?? 0) >= HEAT.hot));
  const med = {}; for (const sp of ['run', 'bike']) med[sp] = median(easy.filter(s => s.sport === sp).map(s => s.actual.avg_hr));
  const pts = easy.filter(s => isNum(byDate[s.date]) && isNum(med[s.sport])).map(s => ({ s, sl: byDate[s.date], d: s.actual.avg_hr - med[s.sport] }));
  const lo = pts.filter(p => p.sl < SLEEP.short), hi = pts.filter(p => p.sl >= SLEEP.short);
  const ok = lo.length >= SLEEP.minEach && hi.length >= SLEEP.minEach;
  // "Clear" only when the difference is bigger than twice its own uncertainty (standard error).
  const vr = a => { const m = avg(a); return a.reduce((x, v) => x + (v - m) ** 2, 0) / (a.length - 1); };
  const dl = lo.map(p => p.d), dh = hi.map(p => p.d), diff = ok ? avg(dl) - avg(dh) : null;
  const clear = ok && Math.abs(diff) >= Math.max(SLEEP.flat, 2 * Math.sqrt(vr(dl) / dl.length + vr(dh) / dh.length));
  return { lo, hi, ok, diff, clear };
}
function sleepVerdict(m) {
  if (!m.ok) return null;
  const d = Math.round(m.diff);
  return !m.clear ? 'No clear effect of short nights on your easy heart rate so far.'
    : `After nights under ${SLEEP.short} hours, your easy heart rate is ${Math.abs(d)} bpm ${d > 0 ? 'higher' : 'lower'}.`;
}
function ddSleep() {
  const m = sleepModel(), v = sleepVerdict(m), sg = x => x == null ? null : (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(Math.round(x));
  let h = ddH('Sleep and easy heart rate', `Easy runs and rides, last ${SLEEP.days} days`) + `<p class="fmt" style="margin:4px 0 8px">${esc(v || 'Not enough data yet.')}</p>`;
  h += `<div class="wrapst">${sts([
    st(`Under ${SLEEP.short} h`, m.lo.length ? `${sg(avg(m.lo.map(p => p.d)))} bpm` : null, null, `${m.lo.length} sessions`),
    st(`${SLEEP.short} h or more`, m.hi.length ? `${sg(avg(m.hi.map(p => p.d)))} bpm` : null, null, `${m.hi.length} sessions`)])}</div>`;
  h += h3('How to read it') + `<p class="sub">Each number is how far your heart rate was from your usual easy heart rate for that sport. A higher heart rate at the same easy effort means the body is still recovering. After a short night, keep the session easy, or swap it for rest.</p>`
    + h3('Based on') + `<p class="sub">Sleep from your Garmin for the night before. Hot sessions (feels like ${HEAT.hot}°C or more) are left out.</p>`;
  return h;
}

// ---------- progress ----------
// What Garmin does not say: fitness at one effort, distance against the race, the plan against what was done, and recovery by the rules of this plan.
const RACE_KM = { swim: 3.8, bike: 180, run: 42.2 };
const foldOpen = new Set(), ddKeep = id => ` id="f_${id}"${foldOpen.has('f_' + id) ? ' open' : ''}`; // what you opened stays open when new data arrives
const okAct = (a, minMin) => isNum(a.min) && a.min >= minMin && isNum(a.avg_hr) && a.avg_hr >= 80;
// Four questions, one at a time. Each card leads with the figure of now, then a sentence that reads its chart.
let progTab = 'fit', fitSp = null;
const PROG = { fit: ['Fitness', 'Getting fitter?', prgFit], race: ['Ironman', 'How far is the race?', prgRace], work: ['Training', 'Doing the plan?', prgWork], rest: ['Recovery', 'Keeping up?', prgRest] };
const weekAvg = (sp, from, to) => { const t = pd(today()); return D.sessions.filter(s => s.sport === sp && s.date > ymd(addD(t, -from)) && s.date <= ymd(addD(t, -to))).reduce((a, s) => a + doneMin(s), 0) / ((from - to) / 7); }; // minutes a week, from..to days back

// Fitter at the same effort, one number a sport: pace in the pool, power and pace at one heart rate. The last 4 weeks against the 8 before.
function fitOf(sp, t) {
  const sw = sp === 'swim', P = sw ? Coach.effPoints(D, 'swim', t) : null, x = sw ? Coach.effTrend(P, 'swim', t) : Coach.steadyTrend(D, sp, t), hr = Coach.STEADY[sp]?.hr;
  return { ...x, has: sw ? P.length > 2 : steadyPts(sp, '').length > 2, v: isNum(x?.now) ? sw ? mss(x.now) : STD[sp].f(x.now) : null, u: sw ? 'per 100 m' : sp === 'run' ? `/km at ${hr}` : `W at ${hr}`, word: x ? sw ? effWord('swim', x) : steadyWord(sp, x) : '', cls: x ? effCls(x) : 'eq' };
}
function fitSay(sp, x) {
  const one = sp === 'swim' ? 'pool swim' : sp === 'run' ? 'steady run outside' : 'steady ride with power', did = { swim: 'swam', bike: 'rode', run: 'ran' }[sp];
  if (x.pct == null) return `Needs two ${one.replace(/^(\w+ \w+|\w+)/, '$1s')} in the last 4 weeks, and two in the 8 before, to compare.`;
  const now = weekAvg(sp, 28, 0), old = weekAvg(sp, 84, 28), vol = `You ${did} ${hm(now)} a week lately, ${hm(old)} before`, few = x.n < 3 || x.nb < 3 ? ` Only ${plural(Math.min(x.n, x.nb), 'session')} on one side, so wait before you trust it.` : '';
  if (Math.abs(x.pct) < 1.5) return `No change against the 8 weeks before. ${vol}.${few}`;
  if (x.pct > 0) return `Fitter at the same effort. ${vol}.${few}`;
  return now < old * .8 ? `${vol}. Less training usually explains a drop like this.${few}` : `Often it is tiredness or hot days. Look again after the next recovery week.${few}`;
}
function prgFit(from, t) {
  const S3 = ['swim', 'bike', 'run'], F = Object.fromEntries(S3.map(sp => [sp, fitOf(sp, t)])), L = S3.filter(sp => F[sp].has), sp = L.includes(fitSp) ? fitSp : L.includes('run') ? 'run' : L[0]; let h = '';
  if (sp) {
    const x = F[sp]; charts.push(['cFit', (W, H) => sp === 'swim' ? effSvg(W, H, 'swim', from, t, 1) : steadySvg(W, H, steadyPts(sp, from), sp)]);
    h = `<section class="card trd"><h3>At the same effort</h3><div class="ft3" role="group" aria-label="Sport">${L.map(k => `<button data-fsp="${k}" aria-pressed="${k === sp}" aria-label="${esc(`${SPORT_NAME[k]}: ${F[k].v ? `${F[k].v} ${F[k].u}. ${F[k].word}` : 'nothing in the last 4 weeks'}`)}">${spIc(k)}<b>${esc(F[k].v ?? '—')}</b><small>${esc(F[k].u)}</small><em class="${F[k].cls}">${esc(F[k].word || 'no data yet')}</em></button>`).join('')}</div>
      <p class="trs">${esc(fitSay(sp, x))}</p><div class="fig" id="cFit"><svg></svg></div><div class="lg">${sp === 'swim' ? effLg('swim', from, t) : steadyLg(sp, x.pct == null ? null : x)}<span>Higher = fitter</span></div>
      <button class="lnkb sm"${ddA(sp === 'swim' ? 'eff:swim' : 'steady:' + sp).replace(' role="button" tabindex="0"', '')}>${sp === 'swim' ? 'Pace, strokes and SWOLF' : 'What changed, session by session'} ›</button></section>`;
  }
  const Z = D.zones || {}, z = [isNum(Z.bike?.ftp_w) ? `FTP ${Z.bike.ftp_w} W` : '', isNum(Z.run?.lthr_bpm) ? `LTHR ${Z.run.lthr_bpm}` : '', isNum(Z.swim?.css_s_per_100) ? `CSS ${mss(Z.swim.css_s_per_100)}` : ''].filter(Boolean).join(', ');
  return h + safe('form', () => formTrendsCard(from, t))
    + `<div class="lgrp"><a class="lrow2" href="#tests"><div><b>Zones and tests</b>${z ? `<small>${esc(z)}</small>` : ''}</div><em>›</em></a><a class="lrow2" href="#history"><div><b>History and records</b><small>Every session, your bests, and this month against last year</small></div><em>›</em></a></div>`;
}

// Where the plan takes each sport: the longest session to come, in km at today's pace.
const SLOT = { swim: [['swim1', 'swim2'], 'Easy swim', 'swim'], bike: [['long_ride'], 'Long ride', 'ride'], run: [['long_run'], 'Long run', 'run'] };
const EASY_FTP = .65; // the middle of zone 2
function peakOf(sp) {
  const w = arr(D.weeks).reduce((b, w) => { const m = Math.max(0, ...SLOT[sp][0].map(k => w.slot_minutes?.[k]).filter(isNum)); return m > (b?.m || 0) ? { m, w: w.week } : b; }, null);
  const t = today(), ftp = sp === 'bike' && ftpAt(t), k = !w ? null : ftp ? { km: rideKmh(t).at(ftp.w * EASY_FTP, .5) * w.m / 60 } : Coach.expectedKm(D, { date: t, sport: sp, status: 'planned', title: SLOT[sp][1], planned_min: w.m }); return w ? { ...w, km: k?.km ?? null } : null;
}
function raceCard() {
  const t = today(), from = ymd(addD(pd(t), -27)), far = L => L.reduce((m, s) => !m || s.actual.km > m.actual.km ? s : m, null);
  const row = sp => {
    const done = D.sessions.filter(s => s.sport === sp && s.status === 'done' && isNum(s.actual?.km) && s.date <= t), R = RACE_KM[sp], rec = far(done.filter(s => s.date >= from)), best = far(done), pk = peakOf(sp), pc = k => Math.min(100, k / R * 100).toFixed(1);
    const say = [rec ? `${Math.round(rec.actual.km / R * 100)}% of the race distance` : 'Nothing in the last 4 weeks', best && best !== rec ? `longest ever ${r1(best.actual.km)} km in ${fd(best.date, { month: 'long' })}${yr(best.date)}` : rec ? `your longest ever, ${fd(rec.date, { day: 'numeric', month: 'short' })}` : ''].filter(Boolean).join(', ');
    return `<div class="rcr"${ddA('sp:' + sp)} style="--s:${sc(sp)}"><div>${spIc(sp)}<b>${esc(SPORT_NAME[sp])}</b><span><b>${rec ? r1(rec.actual.km) : '0'}</b> of ${R} km</span></div><u><i style="width:${pk?.km ? pc(pk.km) : 0}%"></i><i class="y" style="width:${rec ? pc(rec.actual.km) : 0}%"></i></u><p>${esc(say)}.${pk ? ` The plan’s longest ${SLOT[sp][2]} is ${hm(pk.m)}, in week ${pk.w}${pk.km ? `: about ${Math.round(pk.km * (sp === 'swim' ? 10 : 1)) / (sp === 'swim' ? 10 : 1)} km at today’s pace` : ''}.` : ''}</p></div>`;
  };
  return `<section class="card trd"><h3>Your longest against the race</h3>${['swim', 'bike', 'run'].map(row).join('')}<div class="lg"><span><i class="bx" style="background:var(--ink2)"></i>Last 4 weeks</span><span><i class="bx" style="background:rgba(255,255,255,.25)"></i>Where the plan takes you</span></div></section>`;
}
function prgRace() {
  return safe('prediction', predCard) + safe('distance', raceCard)
    + `<div class="lgrp"><a class="lrow2" href="#plan"><div><b>The way there</b><small>All ${D.weeks.length} weeks in one chart</small></div><em>›</em></a></div>`;
}

// One card: its name, the figure of now, what it is set against, a sentence that reads the chart, the charts and their key.
const trend = o => `<section class="card trd"${o.dd ? ddA(o.dd) : ''}><h3>${esc(o.t)}${o.dd ? '<i aria-hidden="true">›</i>' : ''}</h3>${o.v != null ? `<p class="trv"><span><b>${esc(o.v)}</b><small>${esc(o.u || '')}</small></span>${o.d ? `<em class="${o.cls || 'eq'}">${esc(o.d)}</em>` : ''}</p>` : ''}${o.say ? `<p class="trs">${esc(o.say)}</p>` : ''}${o.body || ''}${arr(o.figs).map(([id, fn, h, l]) => { charts.push([id, fn]); return `${l ? `<p class="trl">${l}</p>` : ''}<div class="fig" id="${id}"${h ? ` style="height:${h}px"` : ''}><svg></svg></div>`; }).join('')}${o.lg ? `<div class="lg">${o.lg}</div>` : ''}</section>`;
const lgb = (c, t) => `<span><i class="bx" style="background:${c}"></i>${t}</span>`;

function prgWork(from, t) {
  const wks = volWeeks(from, t), cwk = curWeekNo(), pl = wks.filter(w => !w.pre), T = pl.map(w => Coach.weekTotals(D, w.week)), cl = pl.map((w, i) => T[i].pct != null && w.week < cwk ? T[i].pct : null).filter(isNum), now = Coach.weekTotals(D, cwk).pct, pf = v => `${Math.round(v)}%`, xl = wks.map(w => w.pre ? fd(w.start, { day: 'numeric', month: 'numeric' }) : 'W' + w.week), out = [];
  if (pl.length) { const ok = cl.filter(v => v >= 80).length; out.push(trend({ t: 'Planned time done', v: cl.length ? pf(avg(cl)) : now != null ? pf(now) : null, u: cl.length ? `a week, on average` : 'this week so far', d: cl.length && now != null ? `this week ${pf(now)}` : '',
    say: cl.length ? `${ok} of ${plural(cl.length, 'finished week')} reached 80%. A sport moves up once it has 80% of its own time.` : '',
    figs: [['cAdh', (W, H) => lineSvg(W, H, pl.map(w => w.start), [{ l: 'Done', f: pf, vals: T.map(x => x.pct), color: 'var(--done)', bars: true, lab: true, bc: (v, i) => pl[i].week === cwk ? 'rgba(255,255,255,.34)' : v >= 80 ? 'var(--done)' : v >= 50 ? 'var(--yellow)' : 'var(--red)' }, { l: 'Planned', f: pf, flat: 100, color: 'var(--faint)' }], { zero: true, fmt: pf, xl: pl.map(w => 'W' + w.week), ...wkOpt(pl) })]],
    lg: lgb('var(--done)', '80% or more') + lgb('var(--yellow)', '50 to 79%') + lgb('var(--red)', 'under 50%') + lgb('rgba(255,255,255,.34)', 'this week') })); }
  const H = wks.map(w => wkMin(w)), best = Math.max(0, ...H), a4 = avg(H.slice(-5, -1)), b4 = avg(H.slice(-9, -5));
  out.push(trend({ t: 'Hours by sport', dd: 'vol', v: hm(H[H.length - 1]) ?? '0:00', u: 'this week so far', d: best ? `${hm(best)} best week` : '',
    say: H.length >= 9 && a4 && b4 ? `${hm(a4)} a week over the last 4 full weeks, ${hm(b4)} over the 4 before.` : '',
    figs: [['cVol', (W, h) => stackSvg(W, h, xl, TSPORTS.map(sp => ({ color: sc(sp), l: SPORT_NAME[sp], vals: wks.map(w => wkMin(w, sp) / 60) })), wks.map(w => isNum(w.target_hours) ? w.target_hours : null), wkOpt(wks))]],
    lg: TSPORTS.map(s => lgb(sc(s), SPORT_NAME[s])).join('') + (pl.length ? '<span><i class="tk"></i>Target</span>' : '') }));
  // What was planned in this range and what became of it.
  const p0 = D.plan?.start_date || D.weeks[0]?.start || t, lo = from > p0 ? from : p0, P = D.sessions.filter(s => s.date >= lo && s.date <= t && s.status !== 'planned' && !isExtra(s) && (isNum(s.planned_min) || isStrength(s))), dn = P.filter(s => s.status === 'done').length, q = P.filter(isQ), sk = {};
  P.filter(s => s.status === 'skipped').forEach(s => sk[s.sport] = (sk[s.sport] || 0) + 1); const top = Object.entries(sk).sort((a, b) => b[1] - a[1])[0];
  if (P.length) out.push(`<section class="card trd"><h3>Planned sessions</h3>${figBox([{ v: `${dn} of ${P.length}`, l: lo === p0 ? 'done since the plan started' : 'done in this range' }, ...(q.length ? [{ v: `${q.filter(s => s.status === 'done').length} of ${q.length}`, l: 'hard sessions done' }] : []), ...(top ? [{ v: `${top[1]}`, l: `${(SPORT_ALL[top[0]] || SPORT_NAME[top[0]] || top[0]).toLowerCase()} skipped, the most` }] : [])], 3)}</section>`);
  const E = Coach.effortSplit(D, ymd(addD(pd(t), -27)), t), B = Coach.effortSplit(D, ymd(addD(pd(t), -83)), ymd(addD(pd(t), -28)));
  if (E) out.push(trend({ t: 'Easy and hard time', dd: 'effort', v: `${E.pct.easy}%`, u: 'easy, last 4 weeks', d: B ? `before that ${B.pct.easy}%` : '', say: E.pct.easy >= 75 ? 'Right where the plan wants it: about 80% easy.' : 'The plan wants about 80% easy. Slow down on the easy days.', body: effortBar(E) }));
  // Easy sessions: one dot a day, green under the cap of that day, red over it. A new test moves the line from that day on.
  const capAt = (sp, d) => Coach.capOf(D, sp, d), dx = []; for (let d = pd(from); ymd(d) <= t; d = addD(d, 1)) dx.push(ymd(d));
  const easy = D.sessions.filter(s => s.date >= from && s.date <= t && s.status === 'done' && !isQ(s) && s.actual && okAct(s.actual, 15) && isNum(capAt(s.sport, s.date))), bpm = v => `${r1(v)} bpm`, sps = ['run', 'bike'].filter(sp => easy.some(s => s.sport === sp)), under = L => L.filter(s => s.actual.avg_hr <= capAt(s.sport, s.date)).length;
  if (sps.length) out.push(trend({ t: 'Heart rate on easy days', dd: 'heat', v: `${under(easy.filter(s => sps.includes(s.sport)))} of ${easy.filter(s => sps.includes(s.sport)).length}`, u: 'easy sessions under the cap', say: 'Easy only works when it stays easy. Each dot is one session.',
    figs: sps.map(sp => { const L = easy.filter(s => s.sport === sp), m = {}; for (const s of L) (m[s.date] ??= []).push(s.actual.avg_hr); const cs = dx.map(d => capAt(sp, d)), one = new Set(cs).size === 1;
      return ['cEasy_' + sp, (W, H) => lineSvg(W, H, dx, [{ l: 'Average HR', f: bpm, vals: dx.map(d => m[d] ? Math.round(avg(m[d])) : null), color: sc(sp), line: false, dots: true, r: L.length > 60 ? 2.6 : L.length > 30 ? 3.2 : 4, dc: (v, i) => !isNum(cs[i]) ? sc(sp) : v <= cs[i] ? 'var(--green)' : 'var(--red)' }, one ? { l: 'Cap', f: bpm, flat: cs[0], color: 'var(--green)', band: 'var(--green)', fl: `Cap ${cs[0]}` } : { l: 'Cap', f: bpm, vals: cs, color: 'var(--green)', w: 1.5, end: true, ef: v => `Cap ${v}` }], { head: 22 }), 136, `${spIc(sp)} ${sp === 'run' ? 'Easy runs' : 'Easy rides'}, ${under(L)} of ${L.length} under`]; }),
    lg: lgd('var(--green)', 'Under the cap') + lgd('var(--red)', 'Over the cap') }));
  return out.join('');
}

// Each night from bed to waking, later down. Nights that started after the limit of the morning rule are marked.
function nightSvg(W, H, xs, by, lim) {
  const L = 38, R = 8, T = 10, B = 22, iw = W - L - R, ih = H - T - B, N = xs.map(d => { const x = by[d], b = Coach.bedMin(x?.bedtime), w = Coach.toMin(x?.wake_time); return isNum(b) && isNum(w) && w + 1440 > b ? { b, w: w + 1440, x } : null; }), on = N.filter(Boolean);
  if (!on.length) return `<text x="${W / 2}" y="${H / 2}" fill="var(--faint)" text-anchor="middle" font-size="13">No data in this range</text>`;
  const lo = Math.floor(Math.min(...on.map(n => n.b)) / 60) * 60, hi = Math.ceil(Math.max(...on.map(n => n.w)) / 60) * 60, Y = m => T + (m - lo) / (hi - lo) * ih, sw = iw / xs.length, bw = Math.max(1, Math.min(14, sw * .66)), X = i => L + (i + .5) * sw, st = hi - lo > 840 ? 180 : 120; let g = '';
  for (let m = Math.ceil(lo / st) * st; m <= hi; m += st) if (Math.abs(Y(m) - Y(lim)) >= 13) g += `<line x1="${L}" x2="${W - R}" y1="${Y(m)}" y2="${Y(m)}" stroke="var(--hair)"/><text x="${L - 6}" y="${Y(m) + 4}" fill="var(--faint)" font-size="11" text-anchor="end">${Coach.toClock(m)}</text>`;
  g += N.map((n, i) => n ? `<rect x="${(X(i) - bw / 2).toFixed(1)}" y="${Y(n.b).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2, Y(n.w) - Y(n.b)).toFixed(1)}" rx="${Math.min(4, bw / 2)}" fill="${n.b >= lim ? 'var(--yellow)' : '#818cf8'}"/>` : '').join('');
  g += `<line x1="${L}" x2="${W - R}" y1="${Y(lim)}" y2="${Y(lim)}" stroke="var(--ink2)" stroke-dasharray="4 4" stroke-width="1.5" opacity=".8"/><text x="${L - 6}" y="${Y(lim) + 4}" fill="var(--ink2)" font-size="11" font-weight="700" text-anchor="end">${Coach.toClock(lim)}</text>`;
  const nl = W < 520 ? 3 : 5; for (let k = 0; k < nl; k++) { const i = Math.round(k / (nl - 1) * (xs.length - 1)); g += `<text x="${k === 0 ? L : k === nl - 1 ? W - R : X(i)}" y="${H - 4}" fill="var(--faint)" font-size="11" text-anchor="${k === 0 ? 'start' : k === nl - 1 ? 'end' : 'middle'}">${esc(fd(xs[i], { day: 'numeric', month: 'short' }))}</text>`; }
  HIT = { T, B: T + ih, x: xs.map((_, i) => X(i)), rows: xs.map((d, i) => { const n = N[i]; return { t: fd(d, { weekday: 'short', day: 'numeric', month: 'short' }), dd: 'day:' + d, v: n ? [{ c: n.b >= lim ? 'var(--yellow)' : '#818cf8', l: 'In bed', v: n.x.bedtime, y: Y(n.b) }, { c: '#818cf8', l: 'Up', v: n.x.wake_time, y: Y(n.w) }, ...(isNum(n.x.sleep_hours) ? [{ c: 'var(--ink2)', l: 'Asleep', v: hh(n.x.sleep_hours), y: null }] : [])] : [] }; }) };
  return g;
}
function prgRest(from, t) {
  const all = []; for (let d = pd(from); ymd(d) <= t; d = addD(d, 1)) all.push(ymd(d));
  const by = Object.fromEntries(D.daily.map(x => [x.date, x])), since = k => { const i = all.findIndex(d => by[d]?.[k] != null); return i > 0 ? all.slice(i) : all; }, col = (xs, k) => xs.map(d => isNum(by[d]?.[k]) ? by[d][k] : null), back = (k, a, b = 0) => avg(D.daily.filter(x => x.date > ymd(addD(pd(t), -a)) && x.date <= ymd(addD(pd(t), -b)) && isNum(x[k])).map(x => x[k])), R = Coach.ready(D), b = D.baselines || {}, xh = since('hrv_overnight_ms'), xr = since('rhr_bpm'), out = [], ms = v => `${r1(v)} ms`, bp = v => `${r1(v)} bpm`;
  // Mornings that were not green, by week: three of them hold the plan.
  const F = Coach.flagCauses(D, ymd(addD(pd(t), -13)), t), wks = volWeeks(from, t).filter(w => D.daily.some(x => x.date >= w.start && x.date <= w.end && FLAGS.includes(x.readiness_flag))), cnt = f => wks.map(w => D.daily.filter(x => x.date >= w.start && x.date <= w.end && x.readiness_flag === f).length);
  if (F.days) { const y = cnt('yellow'), r = cnt('red'), held = y.filter((v, i) => v + r[i] >= 3).length;
    out.push(trend({ t: 'Mornings', dd: 'm:readiness_score', v: `${F.days - F.off} of ${F.days}`, u: 'green, last 14 days', say: `${F.causes.length ? `Most often behind the others: ${andList(F.causes.slice(0, 2).map(([c, n]) => `${c}${n > 1 ? ` (${n})` : ''}`))}. ` : ''}${wks.length > 1 ? `${held || 'None'} of ${wks.length} weeks had three or more, which holds the plan.` : ''}`,
      figs: wks.length > 1 ? [['cMor', (W, H) => stackSvg(W, H, wks.map(w => w.pre ? fd(w.start, { day: 'numeric', month: 'numeric' }) : 'W' + w.week), [{ color: 'var(--yellow)', l: 'Yellow', vals: y }, { color: 'var(--red)', l: 'Red', vals: r }], wks.map(() => null), { ...wkOpt(wks), fmt: v => String(v), min: 4, whole: true, parts: true, flat: { v: 3, l: '3 hold the plan' } }), 132]] : [], lg: wks.length > 1 ? lgb('var(--yellow)', 'Yellow mornings') + lgb('var(--red)', 'Red mornings') : '' })); }
  const lim = Coach.bedMin(R.bedtime_after) ?? 1500, bd = Coach.bedStats(D, t), s7 = back('sleep_hours', 7), s28 = back('sleep_hours', 28);
  if (s7 != null || s28 != null) out.push(trend({ t: 'Nights', dd: 'm:sleep_hours', v: hh(s7 ?? s28), u: `a night, last ${s7 != null ? 7 : 28} days`, d: s7 != null && s28 != null ? `${hh(s28)} over 28` : '', say: bd ? `Usually in bed by ${bd.text}. ${bd.late ? `${bd.late} of the last ${bd.n} nights started after ${Coach.toClock(lim)}. Each of those counts against the morning.` : `None of the last ${bd.n} nights started after ${Coach.toClock(lim)}.`}` : '',
    figs: [['cNight', (W, H) => nightSvg(W, H, since('bedtime'), by, lim), 210]], lg: lgb('#818cf8', 'Bed to waking') + lgb('var(--yellow)', `In bed after ${Coach.toClock(lim)}`) }));
  const h7 = (() => { const v = D.daily.filter(x => x.date <= t && isNum(x.hrv_7d_ms)); return v.length ? v[v.length - 1].hrv_7d_ms : back('hrv_overnight_ms', 7); })(), low = R.hrv_base_low, h28 = back('hrv_overnight_ms', 28);
  if (h7 != null) out.push(trend({ t: 'HRV', dd: 'm:hrv_overnight_ms', v: String(Math.round(h7)), u: 'ms, 7-day average', d: isNum(low) ? h7 >= low ? 'in your range' : 'under your range' : '', cls: isNum(low) ? h7 >= low ? 'up' : 'wn' : 'eq', say: isNum(low) ? `Your range starts at ${low}. One low night means little, a falling week does.` : '',
    figs: [['cHrv', (W, H) => lineSvg(W, H, xh, [{ l: 'That night', f: ms, vals: col(xh, 'hrv_overnight_ms'), color: '#7dd3fc', line: false, dots: true, dop: .55 }, { l: '7-day average', f: ms, vals: col(xh, 'hrv_7d_ms'), color: '#7dd3fc', w: 2.5, end: true }, ...(isNum(low) ? [{ l: 'Low edge', f: ms, flat: low, color: 'var(--ink2)', fl: 'Low edge' }] : [])])]], lg: lgd('#7dd3fc', 'Each night') + lgi('#7dd3fc', '7-day average') }));
  const r7 = back('rhr_bpm', 7), r28 = back('rhr_bpm', 28) ?? b.rhr_28d, dr = r7 != null && r28 != null ? Math.round(r7 - r28) : null;
  if (r7 != null) out.push(trend({ t: 'Resting heart rate', dd: 'm:rhr_bpm', v: String(Math.round(r7)), u: 'bpm, 7-day average', d: dr == null ? '' : dr ? `${sgn1(dr)} against 28 days` : 'as usual', cls: dr == null || Math.abs(dr) < 2 ? 'eq' : dr > 0 ? 'wn' : 'up', say: isNum(R.rhr_red) ? `From ${R.rhr_red} the morning counts as a strong warning.` : '',
    figs: [['cRhr', (W, H) => lineSvg(W, H, xr, [{ l: 'That morning', f: bp, vals: col(xr, 'rhr_bpm'), color: 'var(--run)', line: false, dots: true, dop: .55 }, { l: '7-day average', f: bp, vals: rollAvg(col(xr, 'rhr_bpm'), 7), color: 'var(--run)', w: 2.5, end: true }, ...(isNum(R.rhr_red) ? [{ l: 'Strong warning', f: bp, flat: R.rhr_red, color: 'var(--ink2)', fl: `Warning, ${R.rhr_red}` }] : [])])]], lg: lgd('var(--run)', 'Each morning') + lgi('var(--run)', '7-day average') }));
  const m = sleepModel(); if (m.ok) out.push(`<section class="card trd"${ddA('sleep')}><h3>Short nights and easy days<i aria-hidden="true">›</i></h3><p class="trs">${esc(sleepVerdict(m))}</p></section>`);
  return out.join('') || '<div class="empty">No recovery data yet.</div>';
}
function scrTrends() {
  const t = today(), days = { '4w': 28, '12w': 84, '1y': 365 }[range], first = [D.daily[0]?.date, D.sessions[0]?.date, D.plan?.start_date].filter(Boolean).sort()[0] || t, want = days ? ymd(addD(pd(t), -days + 1)) : first, from = want < first ? first < t ? first : t : want;
  charts.length = 0; const [, ask, body] = PROG[progTab];
  return `<h1>Progress</h1>
  <div class="sg pgs" role="group" aria-label="What to look at">${Object.entries(PROG).map(([k, [l]]) => `<button data-prg="${k}" aria-pressed="${k === progTab}">${l}</button>`).join('')}</div>${progTab === 'fit' ? safe('insights', insightsCard) + safe('patterns', patternsCard) : ''}
  <div class="rgr"><h2>${ask}</h2>${progTab === 'race' ? '' : `<div role="group" aria-label="Range">${[['4w', '4w', '4 weeks'], ['12w', '12w', '12 weeks'], ['1y', '1y', 'One year'], ['all', 'All', 'Everything']].map(([k, l, a]) => `<button data-range="${k}" aria-pressed="${range === k}" aria-label="${a}">${l}</button>`).join('')}</div>`}</div>
  <div class="prg">${safe(progTab, () => body(from, t))}</div>`;
}
document.addEventListener('toggle', e => { if (String(e.target.id).startsWith('f_')) foldOpen[e.target.open ? 'add' : 'delete'](e.target.id); }, true);
// ---------- zones and tests ----------
// The number that sets the zones on top, one row per zone, and the coach's notes folded away.
const ZHEAD = { run: [['lthr_bpm', 'Threshold HR', v => `${v} bpm`, 'Not tested yet'], ['easy_hr_range_bpm', 'Easy runs', v => Array.isArray(v) ? `${v[0]}–${v[1]} bpm` : String(v)], ['hr_max_bpm', 'Max HR', v => `${v} bpm`]], bike: [['ftp_w', 'FTP', v => `${v} W`], ['z2_w', 'Easy rides', v => Array.isArray(v) ? `${v[0]}–${v[1]} W` : `${v} W`], ['z2_hr_cap_bpm', 'HR cap, easy', v => `${v} bpm`]], swim: [['css_s_per_100', 'CSS pace', v => isNum(v) ? `${mss(v)} /100m` : String(v)]] };
const ZNAME = ['', 'Very easy', 'Easy', 'Steady', 'Threshold', 'Very hard'];
// Where zones come from: a test on a date, or the coach's estimate.
const zSrc = T => T ? `Test from ${fd(T.date, { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Coach estimate';
const srcPill = (T, what) => `<span class="zsrc${T ? ' t' : ''}">${what ? `<small>${what}</small>` : ''}${esc(zSrc(T))}</span>`;
function zoneCard(sp) {
  const raw = D.zones?.[sp], tn = Object.keys(TEST_SPORT).find(k => TEST_SPORT[k] === sp) || '', Z = Coach.zonesAt(D, sp, today()), T = Z.test;
  if (!T && (!raw || typeof raw !== 'object' || !Object.keys(raw).length)) return `<div class="nd">No zones yet. The coach sets them after the ${esc(tn)} test.</div>`;
  // The coach's numbers, with what a test has set on top.
  const z = { ...raw, ...(sp === 'run' && T ? { lthr_bpm: Z.lthr, easy_hr_range_bpm: Z.easy, hr_zones_bpm: Z.hr } : {}), ...(sp === 'bike' ? { ftp_w: Z.ftp ?? raw?.ftp_w, z2_w: Z.z2w ?? raw?.z2_w, power_zones_w: Z.power } : {}) };
  const C = [['hr_zones_bpm', 'Heart rate'], ['power_zones_w', 'Watts'], ['pace_zones', 'Pace /km']].filter(([k]) => z[k] && typeof z[k] === 'object' && !Array.isArray(z[k]));
  const val = v => v == null ? '—' : Array.isArray(v) ? (v[1] == null ? `${v[0]}+` : !v[0] ? `up to ${v[1]}` : `${v[0]}–${v[1]}`) : dashes(String(v).replace(/\s*\/\s*km/, '').replace(/^slower than /i, '> '));
  const used = new Set([...(ZHEAD[sp] || []).map(x => x[0]), ...C.map(x => x[0])]), rest = Object.entries(z).filter(([k, v]) => v != null && !used.has(k));
  const notes = rest.filter(([, v]) => typeof v === 'string' && v.length > 24), more = rest.filter(([, v]) => !(typeof v === 'string' && v.length > 24));
  const css = sp === 'swim' ? arr(D.tests).filter(x => x && x.test === 'CSS' && pd(x.done) && x.done <= today()).sort((p, q) => p.done.localeCompare(q.done)).pop() : null;
  const src = sp === 'swim' ? srcPill(css && { date: css.done }) : sp === 'bike' ? srcPill(T, 'Watts') + (z.hr_zones_bpm ? srcPill(null, 'Heart rate') : '') : T ? srcPill(T, 'Heart rate') + (z.pace_zones ? srcPill(null, 'Pace') : '') : srcPill(null);
  // A threshold test splits zone 5 in three.
  const rows = [1, 2, 3, 4, 5].flatMap(i => i === 5 && sp === 'run' && T ? ['5a', '5b', '5c'] : [i]).filter(i => C.some(([k]) => z[k]['z' + i] != null)), nm = { '5a': 'Just above', '5b': 'Hard', '5c': 'Very hard' };
  return `<div class="zsrcs">${src}</div><div class="zh">${(ZHEAD[sp] || []).filter(([k, , , no]) => z[k] != null || no).map(([k, l, f, no]) => `<div><small>${l}</small><b>${z[k] != null ? esc(f(z[k])).replace(/ (bpm|W)$/, ' <i>$1</i>') : `<span class="nd">${no}</span>`}</b></div>`).join('')}</div>
    ${sp === 'run' && z.lthr_bpm == null && isNum(z.easy_hr_range_bpm?.[1]) && isNum(z.hr_zones_bpm?.z2?.[1]) && z.easy_hr_range_bpm[1] > z.hr_zones_bpm.z2[1] ? `<p class="sub" style="margin:12px 0 0">For easy runs follow the coach: up to ${z.easy_hr_range_bpm[1]} bpm. The table is the watch’s estimate until the LTHR test.</p>` : ''}
    ${C.length ? `<table class="ztb"><thead><tr><th>Zone</th>${C.map(([, l]) => `<th>${l}</th>`).join('')}</tr></thead><tbody>${rows.map(i => `<tr><td><i style="background:${ZCOL[parseInt(i)]}">${i}</i>${nm[i] || ZNAME[i]}</td>${C.map(([k]) => z[k].z5a || typeof i === 'number' ? `<td>${esc(val(z[k]['z' + i]))}</td>` : i === '5a' ? `<td rowspan="3">${esc(val(z[k].z5))}</td>` : '').join('')}</tr>`).join('')}</tbody></table>` : ''}
    ${T ? `<p class="sub" style="margin:10px 0 0">Used from ${esc(fd(T.date, { day: 'numeric', month: 'short' }))} on. Earlier sessions keep the zones of their own day.</p>` : ''}
    ${notes.length || more.length ? `<details class="dfull"${ddKeep('zn_' + sp)}><summary>The coach’s notes</summary>${more.map(([k, v]) => `<p class="sub">${esc(zlbl(k))}: ${zfmt(v)}</p>`).join('')}${notes.map(([k, v]) => `<p class="sub"><b>${esc(zlbl(k))}.</b> ${esc(v)}</p>`).join('')}</details>` : ''}`;
}
// Which zones held when: one row per test, newest first, and the coach's estimate before the first test.
function zoneHist(sp) {
  const L = sp === 'run' ? Coach.testList(D, 'LTHR') : sp === 'bike' ? Coach.testList(D, 'FTP') : [], t = today(), P = L.filter(x => x.date <= t); if (!P.length) return '';
  const row = (Z, when) => { const r = sp === 'run' ? Z.easy : Z.z2w, big = sp === 'run' ? (Z.lthr ? `${Z.lthr} bpm` : '') : Z.ftp ? `${Z.ftp} W` : ''; return `<tr><td>${esc(when)}</td><td><b>${esc(big || '—')}</b></td><td>${r ? `${r[0]}–${r[1]}` : '—'}</td></tr>`; };
  const d = x => fd(x, { day: 'numeric', month: 'short', year: '2-digit' });
  return h3('Zones over time') + `<table class="cmp"><thead><tr><th>From</th><th>${sp === 'run' ? 'Threshold' : 'FTP'}</th><th>Easy ${sp === 'run' ? 'bpm' : 'W'}</th></tr></thead><tbody>${P.slice().reverse().map(x => row(Coach.zonesAt(D, sp, x.date), `${d(x.date)} · test`)).join('')}${row(Coach.zonesAt(D, sp, Coach.shift(P[0].date, -1)), 'Before · coach estimate')}</tbody></table>`;
}
// "NNN W (95% of the 20-min average…)" -> the number, and the explanation apart.
const resultOf = r => { const m = /^([^(]+)\(([\s\S]*)\)\s*$/.exec(String(r || '')); return m ? [m[1].trim(), m[2].trim()] : [String(r || ''), '']; };
function testRow(x, cur) {
  const [v] = resultOf(x.result), late = !x.done && isNum(x.week) && x.week < cur, [a, b] = isNum(x.week) ? weekRange(x.week) : [null], p = x.done ? null : testSes(x.test), day = p && a && p.date >= ymd(addD(pd(a), -7)) && p.date <= ymd(addD(pd(b), 7)) ? p : null;
  return `<div class="tst"${ddA('test:' + x.test)}><i class="dot" style="background:${sc(TEST_SPORT[x.test])}"></i><span><b>${esc(x.test)}${v ? ` <em>${esc(v)}</em>` : ''}</b><small>${TEST_NAME[x.test] ? esc(TEST_NAME[x.test]) + ' · ' : ''}${x.done ? esc(fd(x.done, { day: 'numeric', month: 'short', year: 'numeric' })) : day ? `${esc(fd(day.date))}${day.start ? ' ' + esc(day.start) : ''}, only on a green morning` : `Week ${esc(x.week ?? '?')}${a ? ', from ' + esc(fd(a, { day: 'numeric', month: 'short' })) : ''}`}</small></span>${x.done ? '<span class="pill s-done">Done</span>' : late ? '<span class="pill s-skipped">Not done</span>' : ''}</div>`;
}
function scrTests() {
  const T = arr(D.tests).filter(Boolean).sort((a, b) => (a.week ?? 0) - (b.week ?? 0)), cur = curWeekNo(), done = T.filter(x => x.done).reverse(), next = T.filter(x => !x.done), nw = next.length ? next[0].week : null, near = next.filter(x => x.week === nw), far = next.filter(x => x.week !== nw);
  return `<p style="margin:0"><a class="sub back" href="#plan">‹ Plan</a></p><h1>Zones and tests</h1>
  ${['run', 'bike', 'swim'].map(sp => `<h2 class="sph">${spIc(sp)}${esc(SPORT_NAME[sp])}</h2><section class="card">${safe('zones', () => zoneCard(sp))}</section>`).join('')}
  <h2>Tests</h2>
  ${T.length ? `<section class="card tsts">${near.map(x => testRow(x, cur)).join('')}${done.map(x => testRow(x, cur)).join('')}${far.length ? `<details class="dfull"${ddKeep('tests')}><summary>${far.length} more later in the plan</summary>${far.map(x => testRow(x, cur)).join('')}</details>` : ''}</section>` : '<div class="empty">No tests scheduled yet.</div>'}`;
}
// ---------- the rules we agreed ----------
// One place for every rule the app and the coach go by. A mark shows only where the coach's own entries can be compared with the rule.
function scrRules() {
  const G = Coach.rulesList(D, today()), all = G.flatMap(g => g.items), chk = all.filter(x => x.ok), off = chk.filter(x => x.ok.bad.length);
  const row = x => `<li><div class="rlh"><b>${esc(x.k)}</b>${x.ok ? (x.ok.bad.length ? '<span class="pill" style="color:var(--yellow)">! Differs</span>' : '<span class="pill" style="color:var(--green)">✓ Matches</span>') : ''}</div><p>${esc(x.v)}</p>${x.ok?.bad.length ? `<p class="rlb">${x.ok.bad.slice(0, 3).map(esc).join('<br>')}${x.ok.bad.length > 3 ? `<br>and ${x.ok.bad.length - 3} more` : ''}</p>` : ''}${x.since ? `<small>Since ${esc(fd(x.since, { day: 'numeric', month: 'short', year: 'numeric' }))}</small>` : ''}</li>`;
  return `<p style="margin:0"><a class="sub back" href="#plan">‹ Plan</a></p><h1>The rules we agreed</h1>
  <section class="card"><b${off.length ? ' style="color:var(--yellow)"' : ' class="up"'}>${off.length ? `! ${plural(off.length, 'rule')} to look at` : '✓ No differences found'}</b><p class="sub" style="margin:4px 0 0">${chk.length} of ${all.length} rules can be checked against what the coach wrote in the last two weeks. The others are listed only.</p><div class="acts"><button class="btn ghost"${ddA('tell:rules')}>Send the rules to the coach</button></div></section>
  ${G.map(g => `<h2>${esc(g.group)}</h2><section class="card"><ul class="rls">${g.items.map(row).join('')}</ul></section>`).join('')}
  <p class="sub" style="margin:16px 0 0">Every change is dated in the <a href="#log">coach log</a>.</p>`;
}
let logAll = false;
const dayTxt = d => fd(d, { weekday: 'short', day: 'numeric', month: 'short' });
// One line of a request to the coach, as a heading and its details: "Easy run 40 (2026-12-31): no coach review" -> "Easy run", "Thu 31 Dec: no coach review".
// The Sheet's field names are for the coach. On the screen they are words.
const FIELD = { sleep_score: 'sleep score', sleep_hours: 'hours of sleep', wake_time: 'wake-up time', rhr_bpm: 'resting heart rate', hrv_overnight_ms: 'HRV', hrv_status: 'HRV status', kcal_in: 'calories eaten', kcal_out: 'calories burned', protein_g: 'protein', carbs_g: 'carbs', fat_g: 'fat', went_well: 'what went well', next_time: 'what to do next time', min: 'time', km: 'distance', avg_hr: 'average heart rate', load: 'training load', rpe: 'how hard it felt', start: 'start time', planned_min: 'planned time', conditions: 'what changes on a yellow or red morning', gct_ms: 'ground contact', gct_balance_left_pct: 'left-right balance', vertical_osc_cm: 'bounce', vertical_ratio_pct: 'bounce ratio', stride_m: 'stride length' };
const inWords = v => v.replace(/ \(null if .*\)$/, '').replace('actual is missing', 'the result is missing').replace(/(missing |dynamics: )(.+)$/, (_, a, b) => a + andList(b.split(', ').map(k => FIELD[k] || k.replace(/_/g, ' '))));
function askParts(x0) {
  const x = { ...x0, text: inWords(x0.text) }, s = x.id ? findSes(x.id) : null, m = /^(.*?) \((\d{4}-\d\d-\d\d)\): (.*)$/.exec(x.text), d = /^(\d{4}-\d\d-\d\d): (.*)$/.exec(x.text);
  return m ? [s ? titleOf(s) : m[1], `${dayTxt(m[2])}: ${m[3]}`] : d ? [cap1(d[2]), dayTxt(d[1])] : [x.text.replace(/\b\d{4}-\d\d-\d\d\b/g, q => pd(q) ? fd(q, { day: 'numeric', month: 'short', year: 'numeric' }) : q), ''];
}
const askRow = (ic, head, sub, dd) => `<div class="lrow2"${dd ? ddA(dd) : ''}>${ic}<div><b>${esc(head)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>${dd ? '<em>›</em>' : ''}</div>`;
const fewRows = (R, n, key) => R.length <= n + 1 ? R.join('') : `${R.slice(0, n).join('')}<details class="lmore"${ddKeep(key)}><summary>${R.length - n} more</summary>${R.slice(n).join('')}</details>`;
// What only the coach can put right, and one button that writes the request.
function waitCard() {
  const L = SRC === 'sample' ? [] : waiting(), ic = ico(CLOCK, 'var(--yellow)', 24);
  return `<h2>Waiting for the coach</h2>${L.length ? `<div class="lgrp">${fewRows(L.map(x => { const [h, s] = askParts(x); return askRow(ic, h, s, x.id ? 's:' + x.id : null); }), 5, 'lgw')}</div>
    <div class="acts"><button class="btn ghost"${ddA('tell:fix')}>${toldAt('fix') ? `✓ Sent ${esc(toldAt('fix'))}` : `Ask the coach to fix ${L.length === 1 ? 'it' : 'them'}`}</button>${LOST.length ? '<button class="btn ghost" id="lostOk">They were removed on purpose</button>' : ''}</div>${LOST.length ? '<p class="sub lgn">Until then the app shows them from the copy on this phone.</p>' : ''}` : `<section class="card"><b class="up">✓ Nothing waits</b><p class="sub" style="margin:4px 0 0">Results, mornings and the coming sessions are complete, and the plan keeps its own rules.</p></section>`}`;
}
// What the app filled in or put right by itself, newest first. Nobody has to do anything.
function handledCard() {
  const t = today(), F = D.feed, from = ymd(addD(pd(t), -14)), ok = ico(TICK, 'var(--green)', 24), A = Plan.autoList(D, t), n = A.filter(x => !x.fixed).length;
  const L = [...Coach.selfFixed(D, t).map(x => [x.text, dayTxt(x.d), 'day:' + x.d, x.d]), ...A.filter(x => x.fixed).map(x => [x.text, `${titleOf(x.s)}, ${dayTxt(x.s.date)}`, 's:' + x.id, x.s.date])].sort((a, b) => b[3].localeCompare(a[3]));
  const g = F ? D.sessions.filter(s => s.feed && s.date >= from && s.date <= t).length : 0;
  const R = [g ? askRow(ok, `${plural(g, 'session')} filled in from Garmin`, 'Time, distance, heart rate and laps, last 14 days') : '', n ? askRow(ok, `${plural(n, 'coming session')} filled in`, 'Steps, goal, and what changes on a yellow or red morning') : '', ...L.map(x => askRow(ok, x[0], x[1], x[2]))].filter(Boolean);
  return `<h2>Handled by the app</h2>${R.length ? `<div class="lgrp">${fewRows(R, 5, 'lgh')}</div>` : ''}<p class="sub lgn">${R.length ? '' : 'Nothing to put right in the last 14 days. '}The app adds up the meals and their vitamins, sets each day’s calorie target, fills in missing steps and swim sets, scores each session against its plan, and shows the morning colour by the rules.</p>`;
}
const TICK = '<circle cx="12" cy="12" r="8.5"/><path d="M8.3 12.2l2.5 2.5 4.9-5.2"/>';
// Hours since Garmin last answered, or null without a direct connection.
const feedOld = () => !D.feed ? null : D.feed.last ? (Date.now() - Date.parse(D.feed.last)) / 36e5 : Infinity;
// One missed reading is nothing. Half a day without Garmin is worth a word, with the reason.
function feedRow() {
  const h = feedOld(); if (h == null || h < 6) return '';
  return `<a class="lrow2" href="#log">${ico(CLOCK, 'var(--red)', 24)}<div><b>No news from Garmin${D.feed.last ? ` since ${esc(new Date(D.feed.last).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' }))}` : ''}</b><small>${esc(D.feed.problem || 'The script that reads it has stopped.')}</small></div><em>›</em></a>`;
}
function dataCard() {
  const when = x => x && !isNaN(x) ? x.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Unknown', F = D.feed, h = feedOld();
  // The last write to the Sheet: a merge does not change D.updated, so take the newest of it and the write log.
  const upd = [D.updated, ...UPD.map(u => u.received_at)].map(x => x ? new Date(x) : null).filter(x => x && !isNaN(x)).sort((x, y) => y - x)[0] || null, recent = UPD.filter(u => Date.now() - Date.parse(u.received_at) < 14 * 864e5), c = localStorage.getItem(CKT), at = lastLoad || (c ? Date.parse(c) : 0);
  const row = (k, v, s, cl) => `<div class="kv"><span>${k}</span><b${cl ? ` class="${cl}"` : ''}>${esc(v)}</b>${s ? `<small>${esc(s)}</small>` : ''}</div>`;
  const say = { db: 'Coach data store', sample: 'Sample data, nothing from the coach yet', cache: LOADERR ? 'Saved copy, the Sheet can’t be read' : 'Saved copy, no connection' }[SRC];
  return `<h2>Where the numbers come from</h2><section class="card kvs">
    ${F ? row('Garmin', h < 6 ? `Read ${sinceTxt(Date.parse(F.last))}` : 'Not answering', h < 6 ? 'Straight from Garmin, each time you open the app' : F.problem || '', h < 6 ? '' : 'down') : row('Garmin', 'Through the coach')}
    ${row('The coach’s Sheet', when(upd), 'Last change the coach signed')}
    ${row('This phone', say || (at ? cap1(sinceTxt(at)) : 'Loading'), SRC === 'api' ? 'Last time it read everything' : '')}
    ${recent.length ? `<details${ddKeep('lgu')}><summary>Recent updates</summary><p class="sub">${recent.slice(0, 8).map(u => esc(when(new Date(u.received_at))) + ` · ${esc(u.mode)} · ${esc(u.sessions)} sessions, ${esc(u.daily)} days`).join('<br>')}</p></details>` : ''}
    ${HIST.length ? `<details${ddKeep('lgv')}><summary>Previous versions</summary><p class="sub">${HIST.slice(0, 8).map(x => esc(when(new Date(x.saved_at))) + ` · ${esc(x.sessions)} sessions, ${esc(x.daily)} days`).join('<br>')}</p></details>` : ''}
    ${API ? '' : `<details${ddKeep('imp')}><summary>Import coach_data.json</summary>
      <p class="sub">Paste the full coach_data.json. It is checked first, then replaces the stored data. The previous version is kept.</p>
      <textarea id="imp" spellcheck="false" placeholder='{ "updated": "2026-12-07T06:00:00Z", "plan": { ... }, ... }'></textarea>
      <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="impGo">Check and save</button><button class="btn ghost" id="impCheck">Check only</button></p>
      <div class="msg" id="impMsg" role="status"></div>
    </details>`}
    <details${ddKeep('cpy')}><summary>Copy the data as JSON</summary><p><button class="btn ghost" id="cpy">Copy to clipboard</button> <span class="msg" id="cpyMsg"></span></p></details>
  </section>${API ? '<div class="acts"><button class="btn ghost" id="reload">Refresh now</button><button class="btn ghost" id="logout">Sign out</button></div>' : ''}`;
}
function logCard() {
  const L = arr(D.coach_log).filter(x => x && (x.change || x.date)).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const by = (logAll ? L : L.slice(0, 8)).reduce((m, x) => m.set(x.date, [...(m.get(x.date) || []), x]), new Map());
  return `<h2>What the coach changed</h2>${L.length ? `<section class="card"><ol class="log">${[...by].map(([d, X]) => `<li><time>${esc(dayTxt(d))}${yr(d)}</time>${X.map((x, i) => String(x.change || '').length > 150 ? `<details class="lgx"${ddKeep(`lg_${d}_${i}`)}><summary><span>${esc(x.change)}</span></summary></details>` : `<p>${esc(x.change || '')}</p>`).join('')}</li>`).join('')}</ol>${L.length > 8 && !logAll ? `<button class="btn ghost" data-logall>Show all ${L.length}</button>` : ''}</section>` : '<div class="empty">No plan changes logged yet.</div>'}`;
}
function scrLog() {
  return `<p style="margin:0"><a class="sub back" href="#plan">‹ Plan</a></p><h1>Coach and data</h1>
  ${[waitCard, handCard, handledCard, logCard, dataCard].map(f => safe(f.name, f)).join('')}`;
}
// ---------- validation & save ----------
function validate(d) {
  const E = [], W = [], isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s), okD = s => s == null || isDate(s);
  if (!d || typeof d !== 'object' || Array.isArray(d)) return { E: ['The top level must be a JSON object.'], W };
  if (typeof d.updated !== 'string' || isNaN(Date.parse(d.updated))) E.push('updated: must be an ISO datetime.');
  if (!d.plan || typeof d.plan !== 'object') E.push('plan: required object.');
  else { if (!okD(d.plan.start_date)) E.push('plan.start_date: YYYY-MM-DD or null.'); if (!okD(d.plan.horizon_end)) E.push('plan.horizon_end: YYYY-MM-DD or null.'); if (d.plan.race != null && (typeof d.plan.race !== 'object' || !okD(d.plan.race.date))) E.push('plan.race: null or {name, date}.'); }
  for (const k of ['phases', 'weeks', 'sessions', 'daily', 'tests', 'coach_log']) if (d[k] != null && !Array.isArray(d[k])) E.push(`${k}: must be an array.`);
  if (d.plan?.race && typeof d.plan.race === 'object' && !okD(d.plan.race.date)) E.push('plan.race.date: YYYY-MM-DD or null.');
  arr(d.sessions).forEach((s, i) => {
    if (!s || typeof s !== 'object') return E.push(`sessions[${i}]: not an object.`);
    if (!isDate(s.date)) E.push(`sessions[${i}].date: YYYY-MM-DD required.`);
    if (s.sport != null && !SPORTS.includes(Coach.sportOf(s.sport))) E.push(`sessions[${i}].sport: "${s.sport}" is not one of ${SPORTS.join('|')}.`);
    if (s.status != null && !STATUS.includes(s.status)) E.push(`sessions[${i}].status: "${s.status}" is not one of ${STATUS.join('|')}.`);
    if (s.planned_min != null && !isNum(s.planned_min)) E.push(`sessions[${i}].planned_min: number or null.`);
    if (s.planned_km != null && !isNum(s.planned_km)) E.push(`sessions[${i}].planned_km: number or null.`);
    if (s.actual != null && typeof s.actual !== 'object') E.push(`sessions[${i}].actual: object or null.`);
    // optional fields used by Form / race prediction / heat
    for (const k of ['load', 'rpe', 'temp_c', 'feels_like_c', 'humidity_pct']) if (s.actual && s.actual[k] != null && !isNum(s.actual[k])) E.push(`sessions[${i}].actual.${k}: number or null.`);
  });
  arr(d.daily).forEach((x, i) => {
    if (!x || typeof x !== 'object') return E.push(`daily[${i}]: not an object.`);
    if (!isDate(x.date)) E.push(`daily[${i}].date: YYYY-MM-DD required.`);
    if (x.readiness_flag != null && !FLAGS.includes(x.readiness_flag)) E.push(`daily[${i}].readiness_flag: green|yellow|red or null.`);
    for (const k of ['sleep_score', 'sleep_hours', 'rhr_bpm', 'hrv_overnight_ms', 'hrv_7d_ms', 'training_readiness', 'body_battery_charged', 'acute_load']) if (x[k] != null && !isNum(x[k])) E.push(`daily[${i}].${k}: number or null.`);
    if (x.readiness_score != null && !(isNum(x.readiness_score) && x.readiness_score >= 0 && x.readiness_score <= 100)) E.push(`daily[${i}].readiness_score: 0 to 100 or null.`);
  });
  arr(d.weeks).forEach((w, i) => { if (!w || !isNum(w.week)) E.push(`weeks[${i}].week: number required.`); else if (!okD(w.start) || !okD(w.end)) E.push(`weeks[${i}]: start/end must be YYYY-MM-DD.`); });
  arr(d.phases).forEach((p, i) => { if (!p || p.id == null) E.push(`phases[${i}].id: required.`); });
  if (!d.current) W.push('current is missing: the week is worked out from the dates.');
  if (!arr(d.weeks).length) W.push('weeks is empty: the Plan screen will be empty.');
  const dup = new Set(), seen = new Set(); arr(d.daily).forEach(x => { if (x?.date) { if (seen.has(x.date)) dup.add(x.date); seen.add(x.date); } });
  if (dup.size) W.push(`daily has duplicate dates: ${[...dup].slice(0, 5).join(', ')}.`);
  return { E: E.length > 40 ? E.slice(0, 40).concat(`…and ${E.length - 40} more.`) : E, W };
}
const byMonth = a => { const m = {}; for (const x of arr(a)) { const k = String(x.date).slice(0, 7); (m[k] ??= []).push(x); } return m; };
async function save(obj) {
  if (!DB) throw new Error('The data store is not available in this view.');
  const meta = { ...obj }; delete meta.sessions; delete meta.daily;
  for (const [col, src, have] of [['sessions', byMonth(obj.sessions), SES], ['daily', byMonth(obj.daily), DAY]]) {
    for (const k of Object.keys(src)) if (JSON.stringify(src[k]) !== JSON.stringify(have[k] || null)) await DB.doc(`${col}/${k}`).set({ items: src[k], updated: obj.updated });
    for (const k of Object.keys(have)) if (!src[k]) await DB.doc(`${col}/${k}`).delete();
  }
  // Keep the version being replaced.
  if (META) { const id = new Date().toISOString().replace(/[^0-9TZ]/g, ''); await DB.doc(`history/${id}`).set({ saved_at: new Date().toISOString(), updated: META.updated ?? null, sessions: Object.values(SES).flat().length, daily: Object.values(DAY).flat().length, meta: META }); }
  await DB.doc('coach/meta').set(meta);
  const old = HIST.slice(29); for (const h of old) await DB.doc(`history/${h.id}`).delete();
}

// ---------- drill-down ----------
// Every number on the screens opens a sheet with its history and detail. Keys:
// m:<daily field> · day:<date> · s:<session id> · sm:<sport>:<metric> · sp:<sport> · wk:<n> · vol · ph:<id> · z:<sport> · test:<type> · race
const MET = {
  readiness_score: { l: 'Morning score', dz: 10, up: true, c: 'var(--green)' },
  sleep_score: { l: 'Sleep score', dz: 5, up: true, c: '#818cf8' },
  sleep_hours: { l: 'Sleep time', dz: 0.5, f: hh, up: true, c: '#818cf8', zero: true },
  hrv_overnight_ms: { l: 'HRV overnight', dz: 4, u: 'ms', up: true, c: '#7dd3fc' },
  hrv_7d_ms: { l: 'HRV 7-day avg', dz: 2, u: 'ms', up: true, c: 'var(--accent)' },
  rhr_bpm: { l: 'Resting HR', dz: 2, u: 'bpm', up: false, c: 'var(--run)' },
  body_battery_charged: { l: 'Body battery charged', dz: 10, up: true, c: 'var(--mobility)' },
  acute_load: { l: 'Acute load', up: null, c: 'var(--bike)' },
};
const mFmt = (k, v) => !isNum(v) ? null : MET[k]?.f ? MET[k].f(v) : `${r1(v)}${MET[k]?.u ? ' ' + MET[k].u : ''}`;
const SMET = { min: 'Time', km: 'Distance', pace: 'Pace', avg_hr: 'Avg HR', avg_power: 'Avg power', load: 'Load', calories: 'Calories', avg_swolf: 'SWOLF', avg_strokes_per_length: 'Strokes / 50m', gct_ms: 'Ground contact', gct_balance_left_pct: 'Left / right', vertical_osc_cm: 'Bounce', vertical_ratio_pct: 'Vertical ratio', stride_m: 'Stride length' };
// Swim-only metrics, shown on done swims when Garmin synced them.
const SWIM_KEYS = ['avg_swolf', 'avg_cadence', 'avg_strokes_per_length'];
const later = () => DR?.d === D ? arr(DR.dr?.sessions) : []; // the draft of a week further ahead, while you look at it
const findSes = id => D.sessions.find(s => sesId(s) === id) || later().find(s => sesId(s) === id) || null;
const paceLbl = sp => sp === 'bike' ? 'Speed' : 'Pace';
const speedOf = s => s.sport === 'bike' && !isOutdoor(s) ? null : paceOf(s); // the km/h of a trainer is not a speed
const smVal = (s, k) => k === 'min' && isStrength(s) ? null : k === 'pace' ? speedOf(s) : (isNum(s.actual?.[k]) ? s.actual[k] : null);
const DYN_KEYS = ['avg_cadence', ...Coach.DYN];
const DYN_F = { gct_ms: v => `${Math.round(v)} ms`, gct_balance_left_pct: v => `${r1(v)} / ${r1(100 - v)}`, vertical_osc_cm: v => `${r1(v)} cm`, vertical_ratio_pct: v => `${r1(v)}%`, stride_m: v => `${v.toFixed(2)} m` };
const smFmt = (sp, k, v) => !isNum(v) ? null : DYN_F[k] ? DYN_F[k](v) : k === 'pace' ? (sp === 'bike' ? `${r1(v)} km/h` : `${mss(v)} /${sp === 'swim' ? '100m' : 'km'}`) : k === 'min' ? hm(v) : k === 'km' ? `${r1(v)} km` : k === 'avg_hr' ? `${Math.round(v)} bpm` : k === 'avg_power' ? `${Math.round(v)} W` : k === 'calories' ? `${kc(v)} kcal` : k === 'avg_swolf' || k === 'avg_cadence' ? String(Math.round(v)) : `${r1(v)}`;
const smLbl = (sp, k) => k === 'pace' ? paceLbl(sp) : k === 'avg_cadence' ? (sp === 'swim' ? 'Stroke Rate (spm)' : 'Cadence') : SMET[k] || k;
const higherBetter = (sp, k) => k === 'pace' ? sp === 'bike' : k === 'avg_hr' || k === 'avg_cadence' || DYN_F[k] ? null : k === 'avg_swolf' || k === 'avg_strokes_per_length' ? false : true;
const TEST_SPORT = { CSS: 'swim', FTP: 'bike', LTHR: 'run' };
const zlbl = k => k === 'css_s_per_100' ? 'CSS pace' : k.replace(/_/g, ' ').replace(/\bw\b/, '(W)').replace(/\bbpm\b/, '(bpm)').replace(/\bftp\b/i, 'FTP').replace(/\bz(\d)\b/i, 'Z$1').replace(/\bhr\b/i, 'HR').replace(/\blthr\b/i, 'LTHR').replace(/^./, c => c.toUpperCase());
const zfmt = v => Array.isArray(v) ? v.map(x => esc(x)).join('–') : (v && typeof v === 'object' ? esc(JSON.stringify(v)) : esc(v));
// Weeks for volume charts: plan weeks, plus calendar weeks (Sunday start) before the plan.
function volWeeks(from, t) {
  const wks = D.weeks.filter(w => w.end >= from && w.start <= t).map(w => ({ ...w }));
  const p0 = D.weeks[0]?.start || D.plan?.start_date || t;
  if (from < p0) {
    const pre = []; let s = pd(from); s = addD(s, -s.getDay());
    for (; ymd(s) < p0 && ymd(s) <= t; s = addD(s, 7)) { const e = ymd(addD(s, 6)); pre.push({ start: ymd(s), end: e < p0 ? e : ymd(addD(pd(p0), -1)), pre: true }); }
    wks.unshift(...pre);
  }
  return wks;
}
const wkLabel = w => w.pre ? fd(w.start, { day: 'numeric', month: 'short' }) : 'W' + w.week;
const wkMin = (w, sp) => sesIn(w.start, w.end).filter(s => !sp || s.sport === sp).reduce((a, s) => a + (sp ? timeMin(s) : doneMin(s)), 0); // no sport: the week's hours, without extras
const wkOpt = wks => ({ titles: wks.map(w => w.pre ? 'Week of ' + fd(w.start, { day: 'numeric', month: 'short', year: 'numeric' }) : `Week ${w.week} · ${fd(w.start, { day: 'numeric', month: 'short' })}`), dd: wks.map(w => w.pre ? null : 'wk:' + w.week) });
const weekOf = date => Coach.weekOf(D, date);

// sheet state: a stack of keys, mirrored in browser history so the phone's back gesture closes a level.
let DDS = [];
const ddCharts = [], ddROs = [];
const ddA = key => ` data-dd="${esc(key)}" role="button" tabindex="0"`;
let ddFrom = null; // what opened the first sheet: it gets the focus back when the sheets close
// While a sheet is open, the rest of the page can't be reached by keyboard or screen reader.
function ddInert() { const on = DDS.length > 0; document.querySelectorAll('header.top,main,nav.tabs').forEach(x => { x.inert = on; }); document.body.style.overflow = on ? 'hidden' : ''; }
// Previous and next day or week replace the open sheet, so Back still leads to where you came from.
function ddGo(key) { if (!DDS.length) return ddOpen(key); DDS[DDS.length - 1] = key; ddDraw(); }
function ddOpen(key) { if (/^tell:food(:|$)/.test(key) && tellState(key.slice(5)).sent) tellSave(key.slice(5), {}); /* already sent: start a new meal */ if (key.startsWith('read:')) { readSet(key.slice(5), true); render(); } /* opened counts as read */ if (!DDS.length) ddFrom = key; DDS.push(key); try { history.pushState({ pg: pageId, dd: DDS.length }, ''); } catch {} ddDraw(); }
function ddClose() { const n = DDS.length; if (!n) return; DDS = []; ddDraw(); try { history.go(-n); } catch {} }
function ddBack() { if (DDS.length <= 1) return ddClose(); DDS.pop(); ddDraw(); try { history.back(); } catch {} }
window.addEventListener('popstate', () => { const n = history.state?.dd || 0; if (n < DDS.length) { DDS.length = n; ddDraw(); } });
function mount(list, ros, root) {
  for (const [id, fn] of list) {
    const el = root.querySelector('#' + id); if (!el) continue;
    const svg = el.querySelector('svg');
    const draw = () => { const W = el.clientWidth, H = el.clientHeight; if (!W) return; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); HIT = null; svg.innerHTML = fn(W, H); el._hit = HIT; tipHide(el); };
    const ro = new ResizeObserver(draw); ro.observe(el); ros.push(ro);
    el.onpointerdown = el.onpointermove = ev => { if (ev.pointerType !== 'mouse' && ev.type === 'pointermove' && !el.querySelector('.ov')) return; tipAt(el, ev); };
    el.onpointerleave = ev => { if (ev.pointerType === 'mouse') tipHide(el); };
  }
}
// A sheet follows the finger down and closes, from its handle or from the top of its text, as sheets do everywhere on a phone.
{
  const el = $('#dd'); let g = null;
  const back = () => { const p = g.p; p.style.transition = 'transform .2s ease-out'; p.style.transform = ''; el.style.background = ''; g = null; };
  el?.addEventListener('touchstart', e => { const p = el.querySelector('.pn'), x = e.target, q = e.touches[0]; g = e.touches.length === 1 && p?.contains(x) && !x.closest('input,textarea') && (p.scrollTop <= 0 || x.closest('.bar')) ? { p, x: q.clientX, y: q.clientY, t: e.timeStamp, d: 0 } : null; }, { passive: true });
  el?.addEventListener('touchmove', e => {
    if (!g) return; const q = e.touches[0], d = q.clientY - g.y;
    if (!g.on) { if (Math.abs(d) < 6 && Math.abs(q.clientX - g.x) < 6) return; if (d <= 0 || d < Math.abs(q.clientX - g.x)) { g = null; return; } g.on = true; }
    if (e.cancelable) e.preventDefault(); g.d = Math.max(0, d); g.p.style.transition = 'none'; g.p.style.transform = `translateY(${g.d}px)`; el.style.background = `rgba(0,0,0,${(.62 * (1 - Math.min(1, g.d / g.p.offsetHeight))).toFixed(3)})`;
  }, { passive: false });
  el?.addEventListener('touchcancel', () => { if (g?.on) back(); g = null; });
  el?.addEventListener('touchend', e => {
    if (!g?.on) { g = null; return; } if (g.d < 110 && (g.d < 40 || g.d / (e.timeStamp - g.t) < .5)) return back(); // far enough, or a quick flick
    const p = g.p; g = null; p.style.transition = 'transform .18s ease-in'; p.style.transform = 'translateY(100%)'; setTimeout(() => { el.style.background = ''; ddClose(); }, 170);
  });
}
let ddHtml = '';
// Every part of a sheet that opens, by its words, so it can be found again after a redraw.
const ddParts = el => { const n = {}; return [...el.querySelectorAll('details')].map(d => { const k = d.querySelector('summary')?.textContent || ''; n[k] = (n[k] || 0) + 1; return [k + n[k], d]; }); };
function ddDraw(keep) {
  ddROs.forEach(r => r.disconnect()); ddROs.length = 0; ddCharts.length = 0;
  const el = $('#dd'); if (!el) return;
  ddInert();
  if (!DDS.length || !D) { el.hidden = true; el.innerHTML = ''; if (ddFrom) { const k = ddFrom; ddFrom = null; [...document.querySelectorAll('main [data-dd],header [data-dd]')].find(x => x.dataset.dd === k)?.focus({ preventScroll: true }); } return; }
  const top = keep ? el.querySelector('.pn')?.scrollTop || 0 : 0;
  let html; try { html = ddBody(DDS[DDS.length - 1]); } catch (e) { console.error(e); html = `<div class="empty">This detail could not be drawn.<br><span class="sub">${esc(e.message)}</span></div>`; }
  if (keep && !el.hidden && html === ddHtml) return mount(ddCharts, ddROs, el); // the same words: only the charts are drawn again
  ddHtml = html; const open = new Map(keep ? ddParts(el).map(([k, d]) => [k, d.open]) : []);
  el.innerHTML = `<div class="pn" role="dialog" aria-modal="true" aria-label="Detail"><div class="bar">${DDS.length > 1 ? '<button class="ib" data-ddback aria-label="Back">‹</button>' : '<span class="ib0"></span>'}<span class="grab"></span><button class="ib" data-ddclose aria-label="Close">✕</button></div>${html}</div>`;
  el.hidden = false; for (const [k, d] of ddParts(el)) if (open.has(k)) d.open = open.get(k);
  el.querySelector('.pn').scrollTop = top;
  mount(ddCharts, ddROs, el);
  if (!keep) el.querySelector('.ib')?.focus({ preventScroll: true });
}
function ddBody(key) {
  const i = key.indexOf(':'), t = i < 0 ? key : key.slice(0, i), a = i < 0 ? '' : key.slice(i + 1);
  const F = { m: ddMetric, day: ddDay, s: ddSes, sm: ddSesMetric, sp: ddSport, wk: ddWeek, vol: ddVol, ph: ddPhase, z: ddZone, test: ddTest, race: ddRace, fit: ddForm, pred: ddPred, heat: ddHeat, sleep: ddSleep, steady: ddSteady, eff: ddEff, effort: ddEffort, tell: ddTell, meal: ddMeal, read: ddRead, basis: ddBasis, phone: ddPhone, ask: ddAsk }[t];
  return F ? F(a) : '<div class="empty">Nothing to show.</div>';
}
const ddc = (fn, h = 180) => { const id = 'ddc' + ddCharts.length; ddCharts.push([id, fn]); return `<div class="fig" id="${id}" style="height:${h}px"><svg></svg></div>`; };
// A sheet's title. color: a dot in front, or the sport's icon when it is a sport's colour.
const ddH = (title, sub, color) => { const sp = /^var\(--(\w+)\)$/.exec(color || '')?.[1]; return `<h2 class="ddt">${SP_PATH[sp] ? spIc(sp) : color ? `<span class="dot" style="background:${color}"></span>` : ''}${title}</h2>${sub ? `<p class="sub ddsub">${sub}</p>` : ''}`; };
const st = (k, v, dd, sub) => `<div class="st"${dd ? ddA(dd) : ''}><div class="k">${esc(k)}</div><div class="v2">${v == null ? ND : esc(v)}</div>${sub ? `<div class="d">${sub}</div>` : ''}</div>`;
const sts = cells => `<div class="sts">${cells.join('')}</div>`;
const h3 = t => `<h3>${t}</h3>`;
// dz: a change smaller than this is normal from day to day, so it stays grey.
const dlt = (v, ref, fmt, goodUp, dz) => { if (!isNum(v) || !isNum(ref)) return ''; const d = v - ref; if (Math.abs(d) < 1e-9) return '<span class="eq">same</span>'; const cls = goodUp == null || Math.abs(d) < (dz || 0) ? 'eq' : (d > 0) === goodUp ? 'up' : 'dn'; return `<span class="${cls}">${d > 0 ? '+' : '−'}${esc(fmt(Math.abs(d)))}</span>`; };
// when: how the date is written. Default: day and month, with the year only when it is long ago. '' leaves it out.
// The year is said only when a date is far enough away to need it.
const yr = d => Math.abs(pd(d) - pd(today())) > 300 * 864e5 ? ` ${d.slice(0, 4)}` : '';
const sesRow = (s, right, when) => `<div class="mini lk"${ddA('s:' + sesId(s))}>${when === '' ? '' : `<span class="mm">${esc(fd(s.date, when || { day: 'numeric', month: 'short', ...(s.date < ymd(addD(new Date(), -300)) ? { year: '2-digit' } : {}) }))}</span>`}<span class="tt">${icoTitle(s)}${star(s)}</span>${right != null ? `<span class="mm">${esc(right)}</span>` : rowEnd(s)}</div>`;
const dayXs = (a, b) => { const xs = []; for (let d = pd(a); ymd(d) <= b; d = addD(d, 1)) xs.push(ymd(d)); return xs; };

function ddMetric(k) {
  const M = MET[k] || { l: zlbl(k) }, f = v => mFmt(k, v);
  const rows = D.daily.filter(x => isNum(x[k]));
  let flags = '';
  if (k === 'readiness_score') {
    const c = { green: 0, yellow: 0, red: 0 }; D.daily.filter(x => x.date <= today() && x.date > ymd(addD(pd(today()), -28))).forEach(x => { if (c[x.readiness_flag] != null) c[x.readiness_flag]++; });
    flags = h3('Last 28 mornings') + figBox(FLAGS.map(fl => ({ v: String(c[fl]), l: fl })), 3);
  }
  if (!rows.length) return ddH(esc(M.l)) + `<div class="empty">No data yet for ${esc(M.l.toLowerCase())}.</div>` + flags;
  const last = rows[rows.length - 1], end = last.date;
  const win = n => rows.filter(x => x.date > ymd(addD(pd(end), -n))).map(x => x[k]);
  const a7 = avg(win(7)), a28 = avg(win(28)), w90 = win(90);
  const base = w90.length >= 20 ? a28 : null; // the line the last days are measured against
  const xs = dayXs([ymd(addD(pd(end), -89)), rows[0].date].sort()[1], end);
  const by = Object.fromEntries(rows.map(x => [x.date, x[k]]));
  const vals = xs.map(d => isNum(by[d]) ? by[d] : null), roll = xs.map((_, i) => avg(vals.slice(Math.max(0, i - 6), i + 1)));
  const fmtAxis = M.f ? M.f : v => r1(v);
  const ser = [{ l: M.l, f, vals, color: M.c || 'var(--accent)', dots: true, w: 1.2, op: .7 }, { l: '7-day avg', f, vals: roll, color: 'var(--accent)', w: 2.5 }];
  if (isNum(base)) ser.push({ l: '28-day average', f, flat: base, color: 'var(--mute)' });
  const recent = rows.slice(-14).reverse();
  return ddH(esc(M.l), `Latest: ${esc(fd(last.date, { weekday: 'short', day: 'numeric', month: 'short' }))}`, M.c)
    + sts([st('Latest', f(last[k]), 'day:' + last.date, dlt(last[k], a28, f, M.up, M.dz) ? dlt(last[k], a28, f, M.up, M.dz) + ' vs 28d avg' : ''),
      st('7-day avg', f(a7), null, dlt(a7, a28, f, M.up, (M.dz || 0) / 2) ? dlt(a7, a28, f, M.up, (M.dz || 0) / 2) + ' vs 28d' : ''), st('28-day avg', f(a28)),
      st('90-day range', w90.length ? `${M.f ? M.f(Math.min(...w90)) : r1(Math.min(...w90))}–${f(Math.max(...w90))}` : null),
      st('Days with data', `${rows.length}`, null, `since ${esc(fd(rows[0].date, { day: 'numeric', month: 'short', year: '2-digit' }))}`)])
    + h3('Last 90 days') + ddc((W, H) => lineSvg(W, H, xs, ser, { fmt: fmtAxis, zero: M.zero }))
    + `<div class="lg">${lgi(M.c || 'var(--accent)', 'Daily')}${lgi('var(--accent)', '7-day rolling avg')}${isNum(base) ? lgi('var(--mute)', '28-day average', 1) : ''}</div>`
    + flags
    + h3('Day by day') + `<table><thead><tr><th>Date</th><th>${esc(M.l)}</th><th>vs 28d avg</th></tr></thead><tbody>${recent.map(x => `<tr${ddA('day:' + x.date)}><td>${esc(fd(x.date))}</td><td><b>${esc(f(x[k]))}</b></td><td>${dlt(x[k], a28, f, M.up, M.dz) || '—'}</td></tr>`).join('')}</tbody></table>`;
}

// One day, whole: the morning, the sessions, the food, and everything else that was measured.
function ddDay(date) {
  const x = D.daily.find(d => d.date === date) || null, ss = [...D.sessions, ...later()].filter(s => s.date === date), n = x?.nutrition, t = today(), wn = weekOf(date), fl = FLAGS.includes(x?.readiness_flag) ? x.readiness_flag : 'none', am = Coach.hasMorning(x);
  const prev = ymd(addD(pd(date), -1)), next = ymd(addD(pd(date), 1)), more = next <= t || D.sessions.some(s => s.date >= next) || D.daily.some(x => x.date >= next), lbl = d => fd(d, { weekday: 'short', day: 'numeric', month: 'short' });
  const nav = `<p class="prow"><button class="pill lk eq" data-ddgo="day:${prev}">‹ ${esc(lbl(prev))}</button>${more ? `<button class="pill lk eq" data-ddgo="day:${next}">${esc(lbl(next))} ›</button>` : ''}${wn ? `<span class="pill lk eq"${ddA('wk:' + wn)}>Week ${wn} ›</span>` : ''}</p>${handBox(x)}`;
  let morning = '', rest = '';
  if (am) {
    const when = s => date === t ? s : s.replace('this morning is', 'the morning was').replace('the rules today', 'the rules that day'), say = fl === 'none' ? (x.readiness_reason || '') : when(readySay(x, fl));
    morning = `<section class="card rdy f-${fl}" style="--fc:${fl === 'none' ? 'var(--faint)' : `var(--${fl})`}"><div class="dlw">${dayDial(date)}${vitals(x)}</div>${say ? `<p class="dll">${nb(esc(say))}</p>` : ''}</section>`;
    const shown = ['sleep_hours', 'sleep_score', 'hrv_overnight_ms', 'rhr_bpm', 'readiness_score'], F = Object.keys(MET).filter(k => isNum(x[k]) && !shown.includes(k)).map(k => ({ v: mFmt(k, x[k]).replace(/ (ms|bpm)$/, ''), l: { hrv_7d_ms: 'HRV, 7 days', body_battery_charged: 'Body Battery charged', acute_load: 'acute load' }[k] || MET[k].l, dd: 'm:' + k }));
    if (x.training_status) F.push({ v: cap1(String(x.training_status).toLowerCase().replace(/_/g, ' ')), l: 'Garmin’s training status' });
    const txt = [x.readiness_reason && x.readiness_reason !== say ? ['The coach wrote', x.readiness_reason] : 0, x.plan_change ? ['Changed that day', x.plan_change] : 0, x.note && x.note !== x.readiness_reason ? ['Note', x.note] : 0].filter(Boolean);
    rest = (F.length ? h3('Also measured') + figBox(F, 2) : '') + (txt.length ? h3('Notes') + txt.map(([k, v]) => `<p class="lpm"><b>${k}.</b> ${esc(v)}</p>`).join('') : '');
  }
  const list = ss.length ? `<div class="lgrp wgrp">${ss.map(s => wkRow(s, wn, s.draft)).join('')}</div>` : `<p class="lpm">${date > t ? 'Nothing planned.' : 'No sessions this day.'}</p>`;
  const P = Coach.foodPlan(n), food = date > t ? (P ? `<p class="lpm">About ${kc(P.kcal)} kcal to eat${P.macros.length ? `: ${esc(P.macros.map(m => `${Math.round(m.g)} g ${m.l.toLowerCase()}`).join(', '))}` : ''}.</p>` : '') : n && (isNum(n.kcal_in) || isNum(n.kcal_out)) ? `<section class="card lf">${foodNow(x)}</section>` : '';
  return ddH(esc(fd(date, { weekday: 'long', day: 'numeric', month: 'long' })) + yr(date), '') + nav
    + (am ? morning : date <= t ? '<p class="nxl">No Garmin data for this morning.</p>' : '') + h3('Sessions') + list
    + (food ? h3('Food') + food + `<div class="lgrp"><button class="lrow2" data-nday="${date}"><div><b>Meals, macros and vitamins</b></div><em>›</em></button></div>` : '') + rest;
}
// Sessions like this one, newest first, in one table. The session itself is the first row when it is done.
function likeTable(s, like) {
  if (!like.length) return '';
  const sp = s.sport, K = ({ run: ['min', 'pace', 'avg_hr'], bike: ['min', 'avg_power', 'avg_hr'], swim: ['km', 'pace', 'avg_hr'] }[sp] || ['min', 'avg_hr', 'load']).filter(k => like.some(o => isNum(smVal(o, k))));
  const short = (k, v) => !isNum(v) ? '—' : k === 'pace' ? (sp === 'bike' ? r1(v) : mss(v)) : k === 'min' ? hm(v) : k === 'km' && sp === 'swim' ? `${Math.round(v * 1000)} m` : k === 'km' ? r1(v) : Math.round(v);
  const hd = { min: 'Time', km: 'Distance', pace: sp === 'swim' ? 'Pace /100m' : sp === 'bike' ? 'km/h' : 'Pace /km', avg_hr: 'Avg HR', avg_power: 'Watts', load: 'Load' };
  const row = (o, l, me) => `<tr${me ? ' class="me"' : ddA('s:' + sesId(o))}><td>${esc(l)}</td>${K.map(k => `<td><b>${esc(short(k, smVal(o, k)))}</b></td>`).join('')}</tr>`;
  const done = s.status === 'done' && s.actual, cmp = done ? K.filter(k => k !== 'min' && k !== 'km').map(k => [k, avg(like.map(o => smVal(o, k)))]).filter(([k, v]) => isNum(v) && isNum(smVal(s, k))) : [];
  const line = cmp.map(([k, v]) => { const d = smVal(s, k) - v, f = k === 'pace' && sp !== 'bike' ? mss(Math.abs(d)) : r1(Math.abs(d)); if (k === 'pace' ? Math.abs(d) < (sp === 'bike' ? .1 : 1) : Math.abs(d) < 1) return `same ${hd[k].replace(/ \/.*/, '').toLowerCase().replace('avg hr', 'heart rate')}`;
    return k === 'pace' ? (sp === 'bike' ? `${f} km/h ${d > 0 ? 'faster' : 'slower'}` : `${f} ${sp === 'swim' ? 'per 100 m' : 'a km'} ${d < 0 ? 'faster' : 'slower'}`) : k === 'avg_hr' ? `heart rate ${Math.round(Math.abs(d))} bpm ${d > 0 ? 'higher' : 'lower'}` : k === 'load' ? `load ${Math.round(Math.abs(d))} ${d > 0 ? 'higher' : 'lower'}` : `${Math.round(Math.abs(d))} W ${d > 0 ? 'more' : 'less'}`; });
  return h3(done ? 'Against sessions like this' : 'Sessions like this') + (line.length ? `<p class="lpm">Against the average of the last ${like.length}: ${esc(line.join(', '))}.</p>` : '')
    + `<table class="cmp"><thead><tr><th>Date</th>${K.map(k => `<th>${esc(hd[k])}</th>`).join('')}</tr></thead><tbody>${done ? row(s, 'This one', true) : ''}${like.slice(0, 4).map(o => row(o, fd(o.date, { day: 'numeric', month: 'short', ...(yr(o.date) ? { year: '2-digit' } : {}) }))).join('')}</tbody></table>`;
}
const fuelBlock = s => { const F = Coach.fuel(s); return !F ? '' : h3('Fuel') + `<div class="fl3">${[['Before', F.before], ['During', F.during], ['After', F.after]].map(([k, v]) => `<div><b>${k}</b><span>${esc(v)}</span></div>`).join('')}</div>`; };
// Every number of a done session. Each one opens its own history.
function actFigs(s) {
  const a = s.actual || {}, sp = s.sport, q = quotaTxt(s), str = isStrength(s), U = { km: sp === 'swim' ? 'metres' : 'km', pace: sp === 'bike' ? 'km/h' : sp === 'swim' ? 'per 100 m' : 'min/km', avg_hr: 'bpm average', avg_power: 'watts average', load: 'training load', calories: 'kcal burned', avg_swolf: 'SWOLF', avg_cadence: 'strokes a min', avg_strokes_per_length: 'strokes / 50 m' };
  const say = (k, v) => k === 'min' ? (isNum(durSec(a)) ? hms(durSec(a)) : hm(v)) : k === 'km' ? (sp === 'swim' ? Math.round(v * 1000).toLocaleString('en-US') : String(r1(v))) : k === 'pace' ? (sp === 'bike' ? String(r1(v)) : mss(v)) : k === 'calories' ? kc(v) : k === 'avg_strokes_per_length' ? String(r1(v)) : String(Math.round(v));
  return [...(str && isNum(a.min) ? [{ v: String(Math.round(a.min)), l: s.planned_min ? `of ${s.planned_min} min` : 'minutes' }] : []), ...['min', 'km', 'pace', 'avg_hr', ...(sp === 'swim' ? SWIM_KEYS : ['avg_power']), 'load', 'calories'].filter(k => isNum(smVal(s, k))).map(k => ({ v: say(k, smVal(s, k)), l: k === 'min' ? (q ? `of ${q} planned` : 'time') : U[k], dd: `sm:${sp}:${k}` }))];
}
// How the run looked: cadence, and the chest strap's running dynamics when the coach sent them. Each number against the usual at this pace.
function dynBlock(s) {
  if (s.sport !== 'run') return '';
  const K = DYN_KEYS.filter(k => isNum(smVal(s, k))); if (!K.length) return '';
  const U = Object.fromEntries(K.map(k => [k, Coach.dynUsual(D, s, k)])), n = Math.max(0, ...Object.values(U).map(u => u?.n || 0)), L = s.actual.gct_balance_left_pct, side = isNum(L) && (L > 52 || L < 48) ? (L > 50 ? 'left' : 'right') : null;
  const d = k => { if (k === 'gct_balance_left_pct') return side ? `more on the ${side}` : 'even'; const u = U[k]; if (!u) return ''; const x = smVal(s, k) - u.v, z = { avg_cadence: 1, gct_ms: 3, vertical_osc_cm: .2, vertical_ratio_pct: .2, stride_m: .02 }[k]; return Math.abs(x) < z ? 'as usual' : `${x > 0 ? '+' : '−'}${k === 'stride_m' ? Math.abs(x).toFixed(2) : k === 'gct_ms' || k === 'avg_cadence' ? Math.round(Math.abs(x)) : r1(Math.abs(x))} vs usual`; };
  const W = { avg_cadence: 'steps a min', gct_ms: 'ms on the ground', gct_balance_left_pct: '% left / right', vertical_osc_cm: 'cm bounce', vertical_ratio_pct: '% vertical ratio', stride_m: 'm stride' };
  return h3('Running form') + figBox(K.map(k => ({ v: k === 'avg_cadence' ? String(Math.round(smVal(s, k))) : smFmt('run', k, smVal(s, k)).replace(/ ?(ms|cm|m|%)$/, ''), l: W[k], d: d(k), dd: 'sm:run:' + k })), 3)
    + (n || side ? `<p class="lpm">${n ? `Usual is your last ${n > 1 ? `${n} runs` : 'run'} at about this pace.` : ''}${side ? ` Over 52% on one side. Tell the coach if a knee, shin or hamstring hurts.` : ''}</p>` : '');
}
// Why this session is in the plan, in a sentence, and how it sits in the progression.
function whyBlock(s) {
  const Y = Plan.why(D, s, today()); if (!Y?.text) return '';
  return h3('Why this session') + `<p class="whyp">${esc(Y.text)}</p>${Y.facts.length ? `<ul class="hw">${Y.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}`;
}
// A number you told the coach to force: what it is now, what stood there, and why. Never hidden, so a wrong one is easy to spot.
const HAND = { min: ['Time', ' min'], sec: ['Time', ' sec'], km: ['Distance', ' km'], avg_hr: ['Average heart rate', ' bpm'], max_hr: ['Highest heart rate', ' bpm'], calories: ['Calories', ' kcal'], load: ['Load', ''], rpe: ['Effort', ' of 10'], avg_power: ['Average power', ' W'], np: ['Normalized power', ' W'], max_power: ['Highest power', ' W'], avg_cadence: ['Cadence', ''], up_m: ['Climb', ' m'], pool_m: ['Pool length', ' m'], start: ['Start', ''], end: ['End', ''], status: ['Status', ''],
  sleep_hours: ['Sleep', ' h'], sleep_score: ['Sleep score', ''], rhr_bpm: ['Resting heart rate', ' bpm'], hrv_overnight_ms: ['HRV', ' ms'], hrv_7d_ms: ['HRV, 7 days', ' ms'], hrv_status: ['HRV status', ''], body_battery_charged: ['Body Battery charged', ''], steps: ['Steps', ''], bedtime: ['Bedtime', ''], wake_time: ['Wake-up', ''], readiness_flag: ['Morning colour', ''], readiness_score: ['Morning score', ''],
  kcal_in: ['Eaten', ' kcal'], kcal_out: ['Burned', ' kcal'], kcal_active: ['Active calories', ' kcal'], kcal_bmr: ['Resting calories', ' kcal'], protein_g: ['Protein', ' g'], carbs_g: ['Carbs', ' g'], fat_g: ['Fat', ' g'], target_kcal: ['Calorie target', ' kcal'], target_protein_g: ['Protein target', ' g'], target_carbs_g: ['Carbs target', ' g'], target_fat_g: ['Fat target', ' g'] };
const handRows = x => !x?.forced ? [] : Object.entries(x.forced.set).map(([k, v]) => { const [l, u] = HAND[k] || [cap1(k.replace(/_/g, ' ')), ''], say = q => k === 'sleep_hours' && isNum(q) ? `${hm(q * 60)} h` : `${isNum(q) ? (Math.abs(q) < 1000 ? Math.round(q * 100) / 100 : kc(q)) : q}${u}`, w = x.forced.was[k]; return k === 'plan' ? 'The plan stays exactly as it was written' : k in x.forced.was || !isNum(v) ? `${l}: ${say(v)}${w != null && w !== v ? `, not ${say(w)}` : ''}` : ''; }).filter(Boolean);
function handBox(x) { const L = handRows(x); return L.length ? `<div class="hnd"><b>Changed by hand</b>${L.map(q => `<p>${esc(q)}</p>`).join('')}<small>${esc(x.forced.why)}</small></div>` : ''; }
function handCard() {
  const t = today(), ic = ico(DRAFT, 'var(--tint)', 24), L = [...D.sessions.filter(s => s.forced).map(s => [s.date, handRows(s), `${titleOf(s)}, ${dayTxt(s.date)}. ${s.forced.why}`, 's:' + sesId(s)]), ...D.daily.filter(x => x.forced).map(x => [x.date, handRows(x), `${dayTxt(x.date)}. ${x.forced.why}`, 'day:' + x.date])].filter(x => x[1].length).sort((a, b) => b[0].localeCompare(a[0]));
  return L.length ? `<h2>Changed by hand</h2><div class="lgrp">${fewRows(L.map(x => askRow(ic, x[1].join(' · '), x[2], x[3])), 5, 'lgm')}</div><p class="sub lgn">You asked for these, so they go before Garmin and the app. To undo one, ask the coach to take its force away.</p>` : '';
}
// What the app did with this row, so nothing changes behind your back.
function appBlock(s) {
  const when = d => fd(d, { weekday: 'short', day: 'numeric', month: 'short' }), L = [...arr(s.fixed).map(x => x.replace(/^./, c => c.toUpperCase())), arr(s.auto).length && !s.draft ? `Filled in what the coach left out: ${andList(arr(s.auto))}` : '', s.moved_from ? `Planned for ${when(s.moved_from)}, done on ${when(s.date)}` : '', s.adopted ? 'The coach wrote no plan for it. What was planned comes from the app’s own draft of that week' : '', s.unplanned ? 'Not in the plan. It came from your watch' : s.feed ? `The numbers come straight from Garmin${s.forced ? ', except what was changed by hand' : ''}` : ''].filter(Boolean);
  return L.length ? `<details class="dfull"${ddKeep('appb')}><summary>What the app did here</summary><ul class="hw">${L.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '';
}
function ddSes(id) {
  const s = findSes(id); if (!s) return '<div class="empty">This session is no longer in the data.</div>';
  const sp = s.sport, done = s.status === 'done', plan = (s.status || 'planned') === 'planned', wn = Coach.weekOfSes(D, s), dy = D.daily.find(d => d.date === s.date), like = Coach.similar(D, s, 6), F = done ? actFigs(s) : [];
  const L = plan ? Coach.longestBefore(D, s) : null, long = L && ['long', 'easy'].includes(kindOf(s)) && Coach.aheadMin(s) > L.actual.min + 1 ? `Your longest ${sword(s)} in 8 weeks. The last one was ${Math.round(L.actual.min)} min.` : '';
  const head = ddH(icoTitle(s), `${esc(fd(s.date, { weekday: 'long', day: 'numeric', month: 'long' }))}${yr(s.date)}${s.start ? `, ${esc(s.start)}${s.end && done && !isStrength(s) ? `–${esc(s.end)}` : ''}` : ''}`)
    + `<p class="prow">${keyPill(s)}${s.draft ? '<span class="pill eq">Draft</span>' : s.unplanned ? '<span class="pill eq">Not planned</span>' : ''}${done ? '' : statusPill(s)}<span class="pill lk eq"${ddA('sp:' + sp)}>All ${esc(SPORT_ALL[sp] || 'sessions')} ›</span>${wn ? `<span class="pill lk eq"${ddA('wk:' + wn)}>Week ${wn} ›</span>` : ''}</p>${handBox(s)}`;
  const morning = dy ? [FLAGS.includes(dy.readiness_flag) ? `${cap1(dy.readiness_flag)}${isNum(dy.readiness_score) ? ` ${dy.readiness_score}` : ''}` : '', isNum(dy.sleep_hours) ? `slept ${hh(dy.sleep_hours)}` : '', isNum(dy.hrv_overnight_ms) ? `HRV ${dy.hrv_overnight_ms}` : '', isNum(dy.rhr_bpm) ? `resting ${dy.rhr_bpm}` : ''].filter(Boolean).join(' · ') : '';
  const day = morning ? `<div class="lgrp"><button class="lrow2" data-dd="day:${s.date}"><div><b>That morning</b><small>${esc(morning)}</small></div><em>›</em></button></div>` : '';
  if (!done) return head + (long && !s.draft ? `<p class="nxl">${esc(long)}</p>` : '') + (plan ? safe('adjust', () => adjustBox(s)) + actions(s) : s.note ? `<p class="nxl">${esc(s.note)}</p>` : '')
    + (s.description || s.workout || (plan && (distTxt(s) || quotaTxt(s))) ? h3(plan ? 'Workout' : 'What was planned') + `<div class="ddwo">${plan ? plannedView(s) : wkView(s)}</div>` : '')
    + (plan ? safe('why', () => whyBlock(s)) + safe('fuel', () => fuelBlock(s)) + wxBlock(s) : '') + safe('like', () => likeTable(s, like)) + appBlock(s);
  return head + safe('review', () => reviewView(s)) + actions(s) + (F.length ? h3('Activity') + figBox(F, 'mix') : '<div class="nd">No activity data synced.</div>')
    + safe('laps', () => lapsBlock(s)) + safe('drift', () => driftBlock(s)) + safe('like', () => likeTable(s, like)) + safe('form', () => dynBlock(s)) + wxBlock(s) + day
    + (s.workout ? `<details class="dfull"><summary>What was planned</summary><div class="ddwo">${wkView(s)}</div></details>` : s.description ? `<details class="dfull"${s.review ? '' : ' open'}><summary>Notes</summary><div class="desc ddesc">${esc(s.description)}</div></details>` : '') + appBlock(s)
    + (garminId(s) ? `<p class="gcl"><a class="btn ghost lnk" target="_blank" rel="noopener" href="https://connect.garmin.com/modern/activity/${garminId(s)}">Open in Garmin Connect</a></p>` : '');
}
function ddSesMetric(arg) {
  const [sp, k] = arg.split(':');
  const ss = D.sessions.filter(s => s.sport === sp && s.status === 'done' && isNum(smVal(s, k)));
  const L = smLbl(sp, k), f = v => smFmt(sp, k, v);
  if (!ss.length) return ddH(`${esc(SPORT_NAME[sp] || sp)} · ${esc(L)}`, '', sc(sp)) + `<div class="empty">No ${esc(L.toLowerCase())} data for this sport yet.</div>`;
  const vals = ss.map(s => smVal(s, k)), t = today();
  const in4 = ss.filter(s => s.date > ymd(addD(pd(t), -28))).map(s => smVal(s, k));
  const hb = higherBetter(sp, k);
  const best = hb == null ? null : ss.reduce((b, s) => b == null || (hb ? smVal(s, k) > smVal(b, k) : smVal(s, k) < smVal(b, k)) ? s : b, null);
  const last = ss.slice(-60), xs = last.map(s => s.date), lv = last.map(s => smVal(s, k));
  const roll = lv.map((_, i) => avg(lv.slice(Math.max(0, i - 4), i + 1)));
  const axis = k === 'stride_m' ? v => v.toFixed(2) : k === 'pace' ? (sp === 'bike' ? r1 : mss) : k === 'min' ? hm : r1;
  return ddH(`${esc(SPORT_NAME[sp] || sp)} · ${esc(L)}`, `${ss.length} sessions with data`, sc(sp))
    + sts([st('Latest', f(vals[vals.length - 1]), 's:' + sesId(ss[ss.length - 1]), esc(fd(ss[ss.length - 1].date, { day: 'numeric', month: 'short' }))),
      st('Avg · last 4 weeks', f(avg(in4)), null, in4.length ? `${in4.length} sessions` : 'no sessions'), st('Avg · all', f(avg(vals))),
      best ? st(hb ? 'Best' : 'Fastest', f(smVal(best, k)), 's:' + sesId(best), esc(fd(best.date, { day: 'numeric', month: 'short', year: '2-digit' }))) : st('Range', k === 'gct_balance_left_pct' ? `${r1(Math.min(...vals))}–${r1(Math.max(...vals))}` : `${String(f(Math.min(...vals))).replace(/ .*$/, '')}–${f(Math.max(...vals))}`)])
    + h3(`Per session · last ${last.length}`) + ddc((W, H) => lineSvg(W, H, xs, [{ l: L, f, vals: lv, color: sc(sp), dots: true, w: 1.2, op: .75 }, { l: '5-session avg', f, vals: roll, color: 'var(--accent)', w: 2.5 }], { fmt: axis, inv: k === 'pace' && sp !== 'bike', zero: k === 'min' || k === 'km', dd: last.map(s => 's:' + sesId(s)), titles: last.map(s => fd(s.date, { weekday: 'short', day: 'numeric', month: 'short', year: '2-digit' }) + ' · ' + (s.title || '')) }))
    + `<div class="lg">${lgi(sc(sp), 'Each session')}${lgi('var(--accent)', '5-session avg')}${k === 'pace' && sp !== 'bike' ? '<span>Higher = faster</span>' : ''}</div>`
    + h3('Sessions') + ss.slice(-20).reverse().map(s => sesRow(s, f(smVal(s, k)))).join('');
}

function ddSport(sp) {
  const all = D.sessions.filter(s => s.sport === sp), done = all.filter(s => s.status === 'done'), t = today();
  if (!all.length) return ddH(esc(SPORT_NAME[sp] || sp), '', sc(sp)) + '<div class="empty">No sessions for this sport yet.</div>';
  const str = sp === 'rings', since = ymd(addD(pd(t), -83)), d12 = done.filter(s => s.date >= since);
  const sum = (a, k) => a.reduce((x, s) => x + (isNum(s.actual?.[k]) ? s.actual[k] : 0), 0);
  const wks = volWeeks(ymd(addD(pd(t), -26 * 7)), t), lab = wks.map(wkLabel), vals = wks.map(w => str ? sesIn(w.start, w.end).filter(s => s.sport === sp && s.status === 'done').length : wkMin(w, sp) / 60);
  const keys = ['pace', 'avg_hr', 'avg_power', 'km', 'min', ...(sp === 'run' ? DYN_KEYS : [])].filter(k => done.some(s => isNum(smVal(s, k))));
  const longest = str ? null : done.filter(s => isNum(s.actual?.min)).sort((a, b) => b.actual.min - a.actual.min)[0];
  const farthest = done.filter(s => isNum(s.actual?.km)).sort((a, b) => b.actual.km - a.actual.km)[0];
  const skipped = all.filter(s => s.status === 'skipped').length;
  return ddH(esc(SPORT_NAME[sp] || sp), `${done.length} sessions done since ${esc(fd(done[0]?.date || all[0].date, { day: 'numeric', month: 'short', year: 'numeric' }))}`, sc(sp))
    + sts([...(str ? [st('Last 12 weeks', d12.length, null, 'sessions'), st('Per week · 12w', r1(d12.length / 12)), st('All time', done.length, null, 'sessions')] : [st('Last 12 weeks', hm(d12.reduce((a, s) => a + timeMin(s), 0)), null, `${d12.length} sessions`), st('Per week · 12w', hm(d12.reduce((a, s) => a + timeMin(s), 0) / 12)),
      st('Distance · 12w', sum(d12, 'km') ? `${r1(sum(d12, 'km'))} km` : null), st('All time', hm(done.reduce((a, s) => a + timeMin(s), 0)), null, sum(done, 'km') ? `${Math.round(sum(done, 'km')).toLocaleString('en-US')} km` : '')]),
      ...(longest ? [st('Longest', hm(longest.actual.min), 's:' + sesId(longest), esc(fd(longest.date, { day: 'numeric', month: 'short', year: '2-digit' })))] : []),
      ...(farthest ? [st('Farthest', `${r1(farthest.actual.km)} km`, 's:' + sesId(farthest), esc(fd(farthest.date, { day: 'numeric', month: 'short', year: '2-digit' })))] : []),
      ...(skipped ? [st('Skipped', `${skipped}`)] : [])])
    + h3(str ? 'Sessions per week · last 26 weeks' : 'Weekly time · last 26 weeks') + ddc((W, H) => stackSvg(W, H, lab, [{ color: sc(sp), l: SPORT_NAME[sp] || sp, vals }], wks.map(() => null), { ...wkOpt(wks), ...(str ? { fmt: v => String(r1(v)) } : {}) }))
    + (keys.length ? h3('Metrics · tap for history') + sts(keys.map(k => { const v = done.filter(s => isNum(smVal(s, k))); return st(smLbl(sp, k), smFmt(sp, k, avg(v.slice(-5).map(s => smVal(s, k)))), 'sm:' + sp + ':' + k, 'avg of last 5'); })) : '')
    + (['swim', 'bike', 'run'].includes(sp) ? `<p><button class="btn ghost"${ddA('z:' + sp)}>${esc(SPORT_NAME[sp])} zones and tests ›</button></p>` : '')
    + h3('Recent sessions') + all.filter(s => s.date <= t).slice(-15).reverse().map(s => sesRow(s)).join('')
    + (all.some(s => s.date > t) ? h3('Coming up') + all.filter(s => s.date > t).slice(0, 6).map(s => sesRow(s)).join('') : '');
}

function ddWeek(nS) {
  const n = +nS, [a, b] = weekRange(n), T = Coach.weekTotals(D, n), w = T.w, ph = phaseById(w?.phase);
  if (!a) return '<div class="empty">This week is not in the plan.</div>';
  const ss = T.ss, t = today(), main = ss.filter(s => !isExtra(s)), cnt = q => main.filter(s => (s.status || 'planned') === q).length, key = ss.filter(isKey);
  const [pa] = weekRange(n - 1), prevD = pa ? Coach.weekTotals(D, n - 1).done : null;
  const dd = D.daily.filter(x => x.date >= a && x.date <= b), da = k => avg(dd.map(x => x[k])), rec = ['sleep_hours', 'sleep_score', 'hrv_overnight_ms', 'rhr_bpm', 'readiness_score'].filter(k => isNum(da(k)));
  const past = D.weeks.filter(x => x.start <= t), lab = past.map(x => 'W' + x.week);
  const stacks = TSPORTS.map(sp => ({ color: sc(sp), l: SPORT_NAME[sp], vals: past.map(x => wkMin(x, sp) / 60) })), mk = past.map(x => isNum(x.target_hours) ? x.target_hours : null);
  const maxW = D.weeks.length ? D.weeks[D.weeks.length - 1].week : n;
  return ddH(`Week ${n}`, `${esc(fd(a, { day: 'numeric', month: 'short' }))} – ${esc(fd(b, { day: 'numeric', month: 'short', year: 'numeric' }))}${ph ? ' · ' + esc(ph.name) : ''}${w?.recovery_week ? ' · Recovery week' : ''}`)
    + `<div class="ddnav">${n > 1 ? `<button class="btn ghost" data-ddgo="wk:${n - 1}">‹ Week ${n - 1}</button>` : ''}${n < maxW ? `<button class="btn ghost" data-ddgo="wk:${n + 1}">Week ${n + 1} ›</button>` : ''}${ph ? `<button class="btn ghost"${ddA('ph:' + ph.id)}>${esc(ph.name)} ›</button>` : ''}</div>`
    + sts([...(a <= t ? [st('Done', hm(T.done) || '0:00', null, T.pct != null ? `of ${hm(T.planned || T.target)}, ${T.pct}%` : '')] : T.planned ? [st('Planned', hm(T.planned))] : []), ...(T.target && !(T.planned && Math.abs(T.target - T.planned) <= T.target * .1) ? [st('Target of the plan', hm(T.target))] : []), ...(T.extra ? [st('Extra', hm(T.extra), null, esc(extraWords(ss)))] : []),
      ...(b < t && prevD != null ? [st('vs previous week', dlt(T.done, prevD, hm, true).replace(/<[^>]+>/g, '') || 'same')] : []),
      ...(main.length && a > t ? [st('Sessions', `${main.length}`)] : main.length ? [st('Sessions', `${cnt('done')} of ${main.length}`, null, [cnt('planned') ? `${cnt('planned')} planned` : '', cnt('skipped') ? `${cnt('skipped')} skipped` : ''].filter(Boolean).join(' · ') || 'all done')] : []), ...(key.length ? [st('Key sessions', a > t ? `${key.length}` : `${key.filter(Coach.isDone).length} of ${key.length}`)] : [])])
    + h3('Sessions') + (ss.length ? ss.map(s => sesRow(s, null, { weekday: 'short', day: 'numeric' })).join('') : '<div class="nd">No sessions planned yet.</div>')
    + (ss.length ? h3('By sport · tap for history') + sportBars(ss, true, a > t) + safe('extras', () => extrasBox(T, n, b < t || (b === t && !ss.some(s => s.status === 'planned')))) : '')
    + (rec.length ? h3('Recovery this week') + sts(rec.map(k => st(MET[k].l + ' avg', mFmt(k, da(k)), 'm:' + k))) : '')
    + (past.length ? h3('Done vs target · every plan week so far') + ddc((W, H) => stackSvg(W, H, lab, stacks, mk, wkOpt(past)), 170) + '<div class="lg"><span>White tick = target hours</span></div>' : '');
}

function ddVol() {
  const t = today(), first = [D.sessions[0]?.date, D.plan?.start_date].filter(Boolean).sort()[0] || t;
  const wks = volWeeks(first, t), tot = wks.map(w => wkMin(w));
  const lastN = n => avg(tot.slice(-n)), peak = tot.length ? Math.max(...tot) : null, pi = tot.indexOf(peak);
  const recent = wks.slice(-52), tb = L => `<table><thead><tr><th>Week</th><th>Done</th><th>Target</th><th>By sport</th></tr></thead><tbody>${L.join('')}</tbody></table>`;
  const rows = wks.slice().reverse().map((w, i) => { const m = tot[tot.length - 1 - i]; return `<tr${w.pre ? '' : ddA('wk:' + w.week)}><td style="white-space:nowrap">${esc(wkLabel(w))}${w.pre ? '' : ` <span class="sub">${esc(fd(w.start, { day: 'numeric', month: 'short' }))}</span>`}</td><td><b>${esc(hm(m))}</b></td><td>${isNum(w.target_hours) ? esc(hh(w.target_hours)) : '—'}</td><td>${SPORTS.map(sp => { const v = wkMin(w, sp), n = sp === 'rings' ? sesIn(w.start, w.end).filter(s => s.sport === sp && s.status === 'done').length : 0; return n ? `<span class="dot" style="display:inline-block;background:${sc(sp)}" title="Strength ${n}"></span> ` : v ? `<span class="dot" style="display:inline-block;background:${sc(sp)}" title="${esc(SPORT_NAME[sp])} ${esc(hm(v))}"></span> ` : ''; }).join('')}</td></tr>`; });
  return ddH('Weekly volume', `Every week since ${esc(fd(first, { day: 'numeric', month: 'short', year: 'numeric' }))}. Strength, hiking, climbing and mobility are not in the hours`)
    + sts([st('This week', hm(tot[tot.length - 1])), st('Avg · 4 weeks', hm(lastN(4))), st('Avg · 12 weeks', hm(lastN(12))), st('Peak week', hm(peak), wks[pi] && !wks[pi].pre ? 'wk:' + wks[pi].week : null, wks[pi] ? esc(wkLabel(wks[pi])) : ''), st('Weeks trained', `${tot.filter(v => v > 0).length}`, null, `of ${tot.length}`)])
    + h3('Last 52 weeks') + ddc((W, H) => stackSvg(W, H, recent.map(wkLabel), TSPORTS.map(sp => ({ color: sc(sp), l: SPORT_NAME[sp], vals: recent.map(w => wkMin(w, sp) / 60) })), recent.map(w => isNum(w.target_hours) ? w.target_hours : null), wkOpt(recent)), 200)
    + `<div class="lg">${TSPORTS.map(s => `<span class="lk"${ddA('sp:' + s)}>${lgi(sc(s), SPORT_NAME[s] + ' ›').replace(/^<span>|<\/span>$/g, '')}</span>`).join('')}</div>`
    + volSoFar(t) + h3('Week by week') + `${tb(rows.slice(0, 12))}${rows.length > 12 ? `<details class="dfull"${ddKeep('volw')}><summary>${rows.length - 12} weeks before that</summary>${tb(rows.slice(12))}</details>` : ''}`;
}
// Hours since the plan started, against its weekly targets. The week that runs counts by its days so far.
function volSoFar(t) {
  const pw = D.weeks.filter(w => w.start <= t); if (pw.length < 2) return ''; let cd = 0, ct = 0; const d = [], g = [];
  for (const w of pw) { cd += wkMin(w) / 60; ct += isNum(w.target_hours) ? w.end <= t ? w.target_hours : w.target_hours * Math.min(1, (pd(t) - pd(w.start)) / 864e5 / 7 + 1 / 7) : 0; d.push(cd); g.push(ct); }
  return h3('Since the plan started') + `<p class="lpm"><b>${hh(cd)}</b> done of ${hh(ct)} asked for so far.</p>` + ddc((W, H) => lineSvg(W, H, pw.map(w => w.start), [{ l: 'Target', f: hh, vals: g, color: 'var(--mute)', w: 2 }, { l: 'Done', f: hh, vals: d, color: 'var(--done)', w: 2.5, dots: true, end: true }], { zero: true, fmt: hh, ...wkOpt(pw) }), 160) + `<div class="lg">${lgi('var(--done)', 'Done')}${lgi('var(--mute)', 'Target')}</div>`;
}

function ddPhase(id) {
  const p = phaseById(id); if (!p) return '<div class="empty">This phase is not in the plan.</div>';
  const W = D.weeks.filter(w => w.phase === id), cur = curWeekNo(), mx = Math.max(1, ...W.map(w => isNum(w.target_hours) ? w.target_hours : 0)), d = x => fd(x, { day: 'numeric', month: 'short', year: 'numeric' });
  return ddH(esc(p.name), esc(`${plural(W.length, 'week')}, ${d(p.start)} to ${d(p.end)}`)) + phaseBody(p, cur >= p.week_from && cur <= p.week_to) + h3('Weeks') + `<div class="pwl">${W.map(w => weekRow(w, cur, mx)).join('')}</div>`;
}
function ddZone(sp) {
  const types = Object.keys(TEST_SPORT).filter(k => TEST_SPORT[k] === sp), cur = curWeekNo();
  const T = arr(D.tests).filter(x => x && (types.includes(x.test) || x.sport === sp)).sort((a, b) => (a.week ?? 0) - (b.week ?? 0)), next = T.find(x => !x.done), done = T.filter(x => x.done).reverse();
  const k = sp === 'bike' ? 'avg_power' : sp === 'run' ? 'avg_hr' : 'pace';
  return ddH(`${esc(SPORT_NAME[sp] || sp)} zones`, '', sc(sp)) + `<div class="card">${zoneCard(sp)}</div>`
    + zoneHist(sp) + h3('Tests') + (T.length ? `<div class="card tsts">${[next, ...done].filter(Boolean).map(x => testRow(x, cur)).join('')}</div>` : '<div class="nd">No tests for this sport.</div>')
    + `<p class="acts" style="margin-top:14px"><button class="btn ghost"${ddA('sm:' + sp + ':' + k)}>${esc(smLbl(sp, k))} history ›</button><button class="btn ghost"${ddA('sp:' + sp)}>All ${esc(SPORT_ALL[sp] || 'sessions')} ›</button></p>`;
}

function ddTest(type) {
  const T = arr(D.tests).filter(x => x && x.test === type).sort((a, b) => (a.week ?? 0) - (b.week ?? 0)), cur = curWeekNo(), sp = TEST_SPORT[type], nx = T.find(x => !x.done && isNum(x.week) && x.week >= cur), done = T.filter(x => x.done);
  const when = x => { const [a] = isNum(x.week) ? weekRange(x.week) : [null]; return `Week ${x.week ?? '?'}${a ? ', from ' + fd(a, { day: 'numeric', month: 'short', ...(a.slice(0, 4) !== today().slice(0, 4) ? { year: '2-digit' } : {}) }) : ''}`; };
  return ddH(`${esc(type)} test`, sp ? `${esc(TEST_NAME[type] || 'Test')}. Sets your ${esc(SPORT_WORD[sp].toLowerCase())} zones.` : '', sp ? sc(sp) : null)
    + (nx ? `<div class="card"><div class="k">Next</div><b>${esc(when(nx))}</b><p class="sub" style="margin:4px 0 0">Only on a green morning, rested and fed. A tired test sets the zones too low.</p></div>` : '')
    + (done.length ? h3('Results') + done.slice().reverse().map(x => { const [v, why] = resultOf(x.result), extra = Object.entries(x).filter(([k, q]) => !['test', 'week', 'done', 'result', 'lthr_bpm', 'ftp_w'].includes(k) && q != null);
      return `<div class="card" style="margin-bottom:8px"><div class="k">${esc(fd(x.done, { day: 'numeric', month: 'short', year: 'numeric' }))}</div><div class="v" style="font-size:26px;margin-top:4px;white-space:normal">${v ? esc(v) : ND}</div>${why ? `<p class="sub" style="margin:6px 0 0">${esc(why)}</p>` : ''}${extra.map(([k, q]) => `<p class="sub" style="margin:4px 0 0">${esc(zlbl(k))}: ${esc(typeof q === 'object' ? JSON.stringify(q) : q)}</p>`).join('')}</div>`; }).join('') : '')
    + (T.some(x => !x.done && x !== nx) ? h3('Later in the plan') + T.filter(x => !x.done && x !== nx).map(x => `<div class="mini lk"${isNum(x.week) ? ddA('wk:' + x.week) : ''}><span class="tt">${esc(when(x))}</span>${isNum(x.week) && x.week < cur ? '<span class="pill s-skipped">Not done</span>' : ''}</div>`).join('') : '')
    + (sp ? `<p><button class="btn ghost"${ddA('z:' + sp)}>${esc(SPORT_NAME[sp])} zones ›</button></p>` : '');
}

function ddRace() {
  const r = D.plan?.race, t = today(), st0 = D.plan?.start_date, end = D.plan?.horizon_end;
  const days = r?.date ? Math.round((pd(r.date) - pd(t)) / 864e5) : null;
  const el = st0 && end ? Math.max(0, Math.min(100, Math.round((pd(t) - pd(st0)) / (pd(end) - pd(st0)) * 100))) : null;
  const tgt = D.weeks.reduce((a, w) => a + (isNum(w.target_hours) ? w.target_hours : 0), 0) * 60;
  const past = D.weeks.filter(w => w.start <= t), done = past.reduce((a, w) => a + wkMin(w), 0), tgtP = past.reduce((a, w) => a + (isNum(w.target_hours) ? w.target_hours : 0), 0) * 60;
  return ddH(esc(r?.name || D.plan?.name || 'The plan'), r?.date ? esc(fd(r.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) : 'No race chosen yet')
    + (r?.date ? '' : `<div class="card"><p style="margin:0 0 12px">Pick a race and the coach builds the plan back from that day: peak, taper and the long brick sessions.</p><button class="btn"${ddA('tell:race')}>Tell the coach your race</button></div>`)
    + sts([...(days != null ? [st('Days to race', `${days}`), st('Weeks to race', `${Math.ceil(days / 7)}`)] : []), st('Plan week', `${curWeekNo()}`, 'wk:' + curWeekNo(), D.weeks.length ? `of ${D.weeks.length}` : ''), st('Plan elapsed', el != null ? `${el}%` : null),
      st('Hours planned · whole plan', tgt ? hm(tgt) : null), st('Done so far', past.length ? hm(done) : null, null, tgtP ? `${Math.round(done / tgtP * 100)}% of target to date` : '')])
    + (el != null ? `<div class="meter" style="margin:6px 0 4px"><i style="width:${el}%;background:var(--accent)"></i></div><div class="lg"><span>${esc(fd(st0, { day: 'numeric', month: 'short', year: 'numeric' }))}</span><span style="margin-inline-start:auto">${esc(fd(end, { day: 'numeric', month: 'short', year: 'numeric' }))}</span></div>` : '')
    + h3('Phases') + (D.phases.map(p => `<div class="mini lk"${ddA('ph:' + p.id)}><span class="dot" style="background:${phCol(p.id)}"></span><span class="tt">${esc(p.name)}</span><span class="mm">W${esc(p.week_from)}–${esc(p.week_to)}</span><span class="mm">${esc(fd(p.start, { day: 'numeric', month: 'short' }))}</span></div>`).join('') || '<div class="nd">No phases yet.</div>');
}

// ---------- render & routing ----------

// ---------- nutrition ----------
// daily[].nutrition, written by the coach each evening: food in vs Garmin calories out.
// The day picked on the Nutrition screen. It opens on today; a picked day is forgotten when you leave the tab or the date changes.
let nutSel = null, nutSelOn = null;
const nutPick = d => { nutSel = d; nutSelOn = today(); render(); };
// Days the screen can show: every day with nutrition data, the days planned ahead too, plus today even before anything is logged (with the latest targets).
function nutView() {
  let ds = nutDays(); const t = today(); if (!ds.length) return ds;
  // Past days with nothing written are shown too, empty, so food and burned calories can still be asked for.
  const by = Object.fromEntries(ds.map(x => [x.date, x])), gaps = []; for (let d = ds[0].date; d < t; d = ymd(addD(pd(d), 1))) if (!by[d]) gaps.push({ date: d, empty: true, nutrition: {} });
  if (gaps.length) ds = [...ds, ...gaps].sort((a, b) => a.date.localeCompare(b.date));
  if (by[t]) return ds;
  const past = ds.filter(x => x.date < t); return [...past, { date: t, empty: true, nutrition: { targets: noKcal(nutTargets({ date: t })) } }, ...ds.filter(x => x.date > t)];
}
// Today with food logged but no Garmin total yet: there is no balance to show, only what was eaten so far.
const nutSoFar = x => x.date === today() && isNum(x.nutrition?.kcal_in) && nutBal(x.nutrition) == null;
function nutCur(ds) {
  const want = nutSel && nutSelOn === today() ? nutSel : today(), i = ds.findIndex(x => x.date === want);
  return i >= 0 ? i : ds.length - 1;
}
// Calories are planned for one date, so a day that borrows older targets takes only the grams.
const noKcal = t => { const { kcal_in, kcal_out_expected, kcal_basis, ...o } = t || {}; return o; };
const NF = new Intl.NumberFormat('en-US'), kc = v => isNum(v) ? NF.format(Math.round(v)) : null;
const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '') + NF.format(Math.abs(Math.round(v)));
const nutDays = () => D.daily.filter(x => x.nutrition && typeof x.nutrition === 'object');
// Days without a food log: nutAssumed = the coach filled in an average intake (e.g. 2,600 kcal), shown as usual but
// marked as an estimate. nutUnlogged = there is no intake number at all, shown as "Not logged".
const noFood = n => !!n && !arr(n.meals).length && !['protein_g', 'carbs_g', 'fat_g'].some(k => isNum(n[k]));
const nutAssumed = n => noFood(n) && n.estimated === true && isNum(n.kcal_in);
const nutUnlogged = n => noFood(n) && !isNum(n.kcal_in);
function nutBal(n) {
  if (!n || nutUnlogged(n)) return null;
  if (isNum(n.balance_kcal)) return n.balance_kcal;
  return isNum(n.kcal_in) && isNum(n.kcal_out) ? n.kcal_in - n.kcal_out : null;
}
function nutState(n) {
  if (nutUnlogged(n)) return { st: 'none', label: 'Not logged', col: 'var(--mute)' };
  const b = nutBal(n), st = ['deficit', 'balanced', 'surplus'].includes(n?.status) ? n.status : b == null ? null : b <= -150 ? 'deficit' : b >= 150 ? 'surplus' : 'balanced';
  return st ? { st, label: { deficit: 'Deficit', balanced: 'Balanced', surplus: 'Surplus' }[st], col: { deficit: 'var(--moved)', balanced: 'var(--green)', surplus: 'var(--bike)' }[st] } : null;
}
const MAC = [['protein_g', 'Protein', '#ff6b81'], ['carbs_g', 'Carbs', '#ffd60a'], ['fat_g', 'Fat', '#bf5af2']];
// The coach's targets for a day, or the latest ones he set when that day has none yet.
function nutTargets(x) { const has = t => t && MAC.some(([k]) => isNum(t[k])); if (has(x?.nutrition?.targets)) return x.nutrition.targets; const L = nutDays().filter(d => d.date <= (x?.date || today()) && has(d.nutrition.targets)); return L.length ? noKcal(L[L.length - 1].nutrition.targets) : {}; }
// Calories burned up to now, when the coach was asked during the day. It never counts as the day's total: that is kcal_out.
function burnNow(x) {
  const n = x?.nutrition; if (x?.date !== today() || !isNum(n?.kcal_out_now) || isNum(n.kcal_out)) return null;
  const at = /^(\d{1,2}):(\d{2})/.exec(n.kcal_out_now_at || ''), old = at && nowMin() - at[1] * 60 - at[2] > 60; return { v: n.kcal_out_now, by: old ? '' : ' so far', at: at ? `${FEED ? 'watch synced' : 'as of'} ${at[0]}` : '' };
}
// Two amounts as one bar: green is what they share, the rest is the difference. On an open day the rest is simply still to eat.
const foodBar = (a, b, col) => { const lo = Math.min(a, b), d = Math.abs(a - b); return a || b ? `<div class="fbr" aria-hidden="true">${lo ? `<i style="flex:${lo}"></i>` : ''}${d ? `<i style="flex:${d};background:${col || 'none'}"></i>` : ''}</div>` : ''; };
const planSay = g => Math.abs(g) < 50 ? 'to break even' : `to end ${kc(Math.abs(g))} ${g < 0 ? 'under' : 'over'}`;
// One day of food, for today and for a day that is over: eaten against burned, what that leaves, and a ring for each macro. Until Garmin closes the day, burned is an estimate and says so.
function foodNow(x) {
  const n = x?.nutrition || {}, T = nutTargets(x), L = Coach.leftToEat(n, T), P = Coach.foodPlan(n), past = x.date < today(), b = nutBal(n), S = nutState(n), now = burnNow(x);
  if (!L && b == null && !isNum(n.kcal_in)) return '';
  const ate = isNum(n.kcal_in) ? n.kcal_in : past ? null : 0, out = isNum(n.kcal_out) ? n.kcal_out : null, goal = P?.kcal ?? L?.kcal, k = isNum(goal) && ate != null ? Math.round(goal - ate) : null, g = T.balance_kcal;
  const burn = out != null ? [kc(out), 'kcal burned'] : now ? [kc(now.v), `kcal burned${now.by}`, now.at] : !past && P?.burn != null ? [`~${kc(P.burn)}`, 'kcal to burn, est.'] : ['—', 'kcal burned'];
  const line = b != null ? `<b><i class="dt" style="background:${S.col}"></i>${S.label}</b>, ${kc(Math.abs(b))} kcal ${b < 0 ? 'under' : 'over'} what you burned.${isNum(g) && Math.abs(b - g) > 200 ? ` The plan was ${planSay(g)}.` : ''}${nutAssumed(n) ? ' Food is the coach’s average day, nothing was logged.' : ''}`
    : past ? (ate == null ? 'No food was logged.' : D.feed?.from && x.date >= D.feed.from ? 'What you burned that day comes in when the watch syncs.' : 'No balance, because the burned calories are missing.')
    : k == null ? '' : k > 50 ? `${kc(k)} kcal left of about ${kc(goal)}` : k >= -50 ? `✓ On target, about ${kc(goal)} kcal` : `${kc(-k)} kcal over the plan of ${kc(goal)}`;
  const mac = L && (!past || MAC.some(([k]) => isNum(n[k])));
  return `<div class="eb"><div><b>${ate == null ? '—' : kc(ate)}</b><small>kcal eaten${nutAssumed(n) ? ', est.' : ''}</small></div><div${out != null || now ? '' : ' class="est"'}><b>${burn[0]}</b><small>${burn[1]}</small>${burn[2] ? `<small class="sy">${esc(burn[2])}</small>` : ''}</div></div>
    ${b != null ? foodBar(n.kcal_in, out ?? n.kcal_in - b, S.st === 'balanced' ? 'color-mix(in srgb,var(--green) 45%,transparent)' : S.col) : ate != null && isNum(goal) ? foodBar(ate, goal, ate > goal ? 'var(--bike)' : '') : ''}${line ? `<p class="ebs">${line}</p>` : ''}
    ${mac ? `<div class="mrs">${L.macros.map(m => macRing(past && !isNum(n[m.k]) ? null : m.v, m.t, esc(m.l), MAC.find(([k]) => k === m.k)[2], !past && b == null)).join('')}</div>` : ''}`;
}
// One macro as a ring: grams eaten in the middle, the ring filled toward the target. left: say what is left or over instead of the target.
function macRing(v, tg, l, c, left) {
  const p = isNum(v) && isNum(tg) && tg > 0 ? Math.min(100, v / tg * 100) : isNum(v) ? 100 : 0, d = isNum(tg) ? Math.round(tg - (isNum(v) ? v : 0)) : null;
  return `<div class="mr"><div class="ring" style="--p:${p};--c:${c}"><b>${isNum(v) ? Math.round(v) : '—'}<small>g</small></b></div><div class="ml2">${l}</div><div class="ms">${d == null ? '&nbsp;' : !left ? `of ${Math.round(tg)} g` : d > 5 ? `${d} g left` : d >= -5 ? '✓ on target' : `${-d} g over`}</div></div>`;
}
// Both buttons work for today and for a day that is over: then the message names the date. With a Garmin feed there is no need to ask for burned calories.
const onDay = (k, date) => date && date < today() ? `${k}:${date}` : k;
function foodActs(date) {
  const f = onDay('food', date), k = onDay('burn', date), told = toldAt(f), asked = toldAt(k);
  return `<div class="acts two">${waBtn(onDay('eat', date), told ? `✓ ${esc(told)} · add more` : 'Tell what you ate')}${FEED ? '' : waBtn(k, asked ? `✓ Asked ${esc(asked)}` : 'Update burned')}</div><button class="lnkb sm"${ddA('tell:' + f).replace(' role="button" tabindex="0"', '')}>Pick from your usual meals</button>`;
}
function nutTodayCard() {
  if (!nutDays().length) return '';
  const x = nutView().find(x => x.date === today()), n = x.nutrition, b = nutBal(n), S = nutState(n);
  const head = '<h2>Food <a class="h2s" href="#food">Details ›</a></h2>';
  if (b != null && !x.empty) return `${head}<a class="card nt" href="#food" style="margin-top:0"><div><small>Today is closed</small><b style="color:${S?.col || 'var(--ink)'}">${S ? S.label : 'Logged'} <span>${sgn(b)} kcal${nutAssumed(n) ? ' · estimate' : ''}</span></b><small>${kc(n.kcal_in)} eaten · ${kc(n.kcal_out)} burned</small></div><i>›</i></a>`;
  const body = foodNow(x); if (!body) return '';
  return `${head}<section class="card lf" data-href="#food">${body}${foodActs()}</section>`;
}
// Where a calorie target comes from, line by line. The coach writes it as one sentence: "2000 resting + 200 base + long run 60 min x 11 = 660; total 2860".
// null when the sentence cannot be read or does not add up to the target: then it is shown as it was written.
function basisRows(T) {
  const K = T?.kcal_in, src = String(T?.kcal_basis || '').replace(/\([^)]*\)/g, '').replace(/^.*?=\s*(?=\d[\d,]*\s*resting)/i, '').split(/;|\.\s|\.$/)[0], num = v => +v.replace(/,/g, '');
  const R = src.split(/\s\+\s/).map(p => p.split(/,(?!\d)/)[0].trim()).filter(Boolean).map(p => {
    const a = /^(\d[\d,]*)\s+(?!(?:min|m|km)\b)([a-z].*)$/i.exec(p), b = /^(.*?[a-z].*?)(?:\s*x\s*[\d.]+)?\s*[=~]?\s*(\d[\d,]*)$/i.exec(p), l = (a ? a[2] : b ? b[1] : p).trim(), v = a ? num(a[1]) : b ? num(b[2]) : null;
    return /^rest/i.test(l) ? { k: 'rest', l: 'Resting', v } : /^(base|moving)/i.test(l) ? { k: 'base', l: /30-day/.test(T.kcal_basis) ? `Moving around, 30-day average${(/average( of (?:training|rest) days)/.exec(T.kcal_basis) || ['', ''])[1]}` : 'Moving around', v } : { k: 'train', l: cap1(l), v };
  });
  if (!isNum(K) || R.length < 2 || R[0].k !== 'rest') return null;
  const no = R.filter(r => r.v == null), sum = R.reduce((t, r) => t + (r.v || 0), 0);
  if (no.length === 1 && K > sum) no[0].v = Math.round(K - sum); else if (no.length || Math.abs(sum - K) > 15) return null;
  return R;
}
function whyKcal(x, open) {
  const T = x?.nutrition?.targets; if (!isNum(T?.kcal_in)) return '';
  const R = basisRows(T), rows = R ? `<ul class="bsr">${R.map(r => `<li><span>${esc(r.l)}</span><b>${kc(r.v)}</b></li>`).join('')}</ul>` : T.kcal_basis ? `<p class="lpm">${esc(T.kcal_basis)}</p>` : '', n = x.nutrition, act = n.kcal_active ?? n.active_kcal, rst = n.kcal_bmr ?? n.resting_kcal;
  const more = [isNum(n.kcal_out) && isNum(act) && isNum(rst) ? `Burned in the end: ${kc(rst)} resting and ${kc(act)} active.` : '', T.by === 'site' && isNum(T.was) && Math.abs(T.was - T.kcal_in) > 50 ? `The coach wrote ${kc(T.was)}. This one is worked out from the day’s sessions.` : ''].filter(Boolean).join(' ');
  return !rows ? '' : open ? rows + (more ? `<p class="lpm">${more}</p>` : '') : `<details class="dfull"${ddKeep('kcal_' + x.date)}><summary>${x.date < today() ? `The plan was ${kc(T.kcal_in)} kcal` : `Where ${kc(T.kcal_in)} comes from`}</summary>${rows}${more ? `<p class="lpm">${more}</p>` : ''}</details>`;
}
// The balance of the last days, one bar a day. A tap shows the day's numbers and opens it.
function balSvg(W, H, ds, sel, tgt) {
  const L = 42, T = 10, B = H - 22, iw = W - L, sw = iw / ds.length, bw = Math.min(20, sw - 4), vals = ds.map(x => nutBal(x.nutrition)), fin = vals.filter(isNum).concat(isNum(tgt) ? [tgt] : []), hi = Math.max(200, ...fin) * 1.06, lo = Math.min(-200, ...fin) * 1.06;
  const Y = v => T + (hi - v) / (hi - lo) * (B - T), X = i => L + i * sw + sw / 2, y0 = Y(0); let g = '';
  for (const v of niceTicks(lo, hi, 4)) g += `<line x1="${L}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"${v ? '' : ' stroke-width="1.5"'}/><text x="${L - 6}" y="${Y(v) + 4}" fill="var(--faint)" font-size="11.5" text-anchor="end">${v ? sgn(v) : 0}</text>`;
  ds.forEach((x, i) => {
    const v = vals[i], c = nutState(x.nutrition)?.col || 'var(--faint)', on = x.date === sel, y = isNum(v) ? Y(v) : y0, h = Math.max(2, Math.abs(y - y0)), r = Math.min(4, bw / 2, h), x0 = X(i) - bw / 2, x1 = X(i) + bw / 2, up = v >= 0, e = up ? y0 - h : y0 + h, q = up ? r : -r;
    g += isNum(v) ? `<path d="M${x0},${y0}V${e + q}Q${x0},${e} ${x0 + r},${e}H${x1 - r}Q${x1},${e} ${x1},${e + q}V${y0}Z" fill="${c}"${nutAssumed(x.nutrition) ? ' opacity=".45"' : ''}/>` : `<circle cx="${X(i)}" cy="${y0}" r="2" fill="var(--faint)"/>`;
    if (sw >= 19 || i % 2 === (ds.length - 1) % 2) g += `<text x="${X(i)}" y="${H - 5}" text-anchor="middle" font-size="11.5" fill="${on ? 'var(--ink)' : 'var(--faint)'}"${on ? ' font-weight="700"' : ''}>${pd(x.date).getDate()}</text>`;
  });
  if (isNum(tgt) && Math.abs(tgt) >= 50) g += `<line x1="${L}" x2="${W}" y1="${Y(tgt)}" y2="${Y(tgt)}" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${W}" y="${Y(tgt) - 5}" fill="var(--ink2)" font-size="11.5" text-anchor="end">Target ${sgn(tgt)}</text>`;
  HIT = { T, B, x: ds.map((_, i) => X(i)), rows: ds.map((x, i) => { const n = x.nutrition || {}, S = nutState(n); return { t: fd(x.date, { weekday: 'short', day: 'numeric', month: 'short' }), nd: x.date, v: [{ c: 'var(--green)', l: 'Eaten', v: isNum(n.kcal_in) ? kc(n.kcal_in) : '—', y: null }, { c: 'var(--ink2)', l: 'Burned', v: isNum(n.kcal_out) ? kc(n.kcal_out) : '—', y: null }, ...(isNum(vals[i]) ? [{ c: S.col, l: S.label, v: sgn(vals[i]), y: null }] : [])] }; }) };
  return g;
}
// Vitamins and minerals: daily[].nutrition.micros, compared with targets (coach's nutrition.micro_targets, else Daily Values).
const MIC = [
  ['iron_mg', 'Iron', 'mg', 18, 'Lentils, chickpeas, tofu, spinach, sardines. Add vitamin C to absorb it'],
  ['calcium_mg', 'Calcium', 'mg', 1300, 'Yogurt, cheese, tahini, sardines, almonds'],
  ['magnesium_mg', 'Magnesium', 'mg', 420, 'Nuts, seeds, oats, beans, dark chocolate'],
  ['potassium_mg', 'Potassium', 'mg', 4700, 'Potatoes, bananas, dates, beans, yogurt'],
  ['zinc_mg', 'Zinc', 'mg', 11, 'Pumpkin seeds, chickpeas, eggs, cheese, cashews'],
  ['vit_c_mg', 'Vitamin C', 'mg', 90, 'Peppers, citrus, kiwi, strawberries'],
  ['vit_d_mcg', 'Vitamin D', 'mcg', 20, 'Sun, salmon, eggs. Often needs a supplement: ask the coach'],
  ['b12_mcg', 'Vitamin B12', 'mcg', 2.4, 'Fish, eggs, dairy'],
  ['folate_mcg', 'Folate', 'mcg', 400, 'Leafy greens, lentils, avocado, broccoli'],
  ['omega3_g', 'Omega-3', 'g', 1.6, 'Salmon, sardines, walnuts, flax, chia'],
  ['fiber_g', 'Fiber', 'g', 30, 'Vegetables, legumes, whole grains, fruit'],
  ['sodium_mg', 'Sodium', 'mg', 2300, 'Salt lost in sweat: more on long or hot sessions', 'info'],
];
// The coach's goals for them hold until new ones are written.
const micGoals = date => { const L = nutDays().filter(x => x.nutrition.micro_targets && typeof x.nutrition.micro_targets === 'object'), on = L.filter(x => x.date <= date); return (on.length ? on[on.length - 1] : L[0])?.nutrition.micro_targets || {}; };
// One meal, food by food: meals[].foods = [{ food, amount, kcal, protein_g, carbs_g, fat_g, + any key of MIC }], estimated by the coach.
const mealsOf = x => arr(x?.nutrition?.meals).filter(m => m && typeof m === 'object');
const foodsOf = m => arr(m?.foods).filter(f => f && typeof f === 'object' && (f.food || f.name));
// A meal called "Lunch" says nothing, so its food is the title and "Lunch" the small word under it. Every number here is an estimate, so names do not repeat that.
const MEAL_GEN = /^(?:main meal|meal|breakfast|lunch|dinner|snack|evening(?: food)?|supper|dessert|brunch|post-?workout|pre-?workout|supplements?|alcohol)(?:\s*\d)?$/i;
function mealTxt(m) {
  const cl = t => String(t ?? '').replace(/\s*\((?:est[a-z]*\.?|photo|label)[^)]*\)/gi, '').replace(/\s+estimated$/i, '').trim(), name = cl(m.name) || 'Meal', what = arr(m.items).length ? m.items.map(cl).join(', ') : cl(Array.isArray(m.items) ? '' : m.items) || foodsOf(m).map(f => cl(f.food || f.name)).join(', '), gen = MEAL_GEN.test(name) && what, [t, ...at] = name.split(/\s+-\s+/);
  return { t: cap1(gen ? what : t), s: gen ? cap1(name) : at.join(', '), g: !!gen };
}
function mealRow(m, date, i) {
  const X = mealTxt(m), tm = /^\d{1,2}:\d{2}/.exec(m.time || '')?.[0] || '', nil = !(m.kcal > 0);
  return `<button class="mlr" data-dd="meal:${date}:${i}"><time>${esc(tm)}</time><div><b>${esc(X.t)}</b><small>${[X.s, isNum(m.protein_g) && m.protein_g >= 1 ? `${Math.round(m.protein_g)} g protein` : ''].filter(Boolean).map(esc).join(' · ')}</small></div><em>${nil ? '' : `${kc(m.kcal)}<small>kcal</small>`}</em><i aria-hidden="true">›</i></button>`;
}
function ddMeal(a) {
  const [date, i] = a.split(':'), x = D.daily.find(d => d.date === date), n = x?.nutrition, m = mealsOf(x)[+i];
  if (!m) return '<div class="empty">This meal is no longer in the data.</div>';
  const F = foodsOf(m), sum = k => F.length && F.every(f => isNum(f[k])) ? F.reduce((s, f) => s + f[k], 0) : null, tot = k => isNum(m[k]) ? m[k] : sum(k), X = mealTxt(m);
  const T = nutTargets(x), K = tot('kcal'), sK = sum('kcal'), num = v => v >= 10 ? Math.round(v).toLocaleString('en-US') : String(Math.round(v * 10) / 10);
  const G = micGoals(date), mic = f => MIC.map(([k, l, u, def]) => { const t = isNum(G[k]) ? G[k] : def; return isNum(f[k]) && f[k] > 0 ? { k, l, u, v: f[k], p: f[k] / t * 100 } : null; }).filter(Boolean).sort((p, q) => q.p - p.p);
  // A food opens to its vitamins and minerals. The row itself has what counts: calories and the three macros.
  const food = f => { const M = mic(f), mac = MAC.filter(([k]) => isNum(f[k])).map(([k, l]) => `${l.toLowerCase()} ${num(f[k])} g`).join(' · '), line = `<div><b>${esc(f.food || f.name)}</b><small>${esc([f.amount, mac].filter(Boolean).join(' · '))}</small></div><em>${isNum(f.kcal) ? `${kc(f.kcal)}<small>kcal</small>` : '—'}</em>`;
    return M.length ? `<details class="fdd"><summary>${line}</summary><p>${M.map(r => `${esc(r.l)} ${num(r.v)} ${esc(r.u)} (${Math.round(r.p)}%)`).join(', ')}</p></details>` : `<div class="fdd"><div class="fds0">${line}</div></div>`; };
  return ddH(esc(X.g ? X.s : X.t), `${esc(fd(date, { weekday: 'long', day: 'numeric', month: 'long' }))}${m.time ? `, ${esc(m.time)}` : ''}${X.s && !X.g ? ` · ${esc(X.s)}` : ''}`)
    + (X.g && F.length !== 1 ? `<p class="nxl">${esc(X.t)}</p>` : '') + figBox([{ v: isNum(K) ? kc(K) : '—', l: 'kcal', d: isNum(K) && n.kcal_in > 0 ? `${Math.round(K / n.kcal_in * 100)}% of the day’s food` : '' }, ...MAC.map(([k, l]) => { const v = tot(k); return { v: isNum(v) ? `${num(v)} g` : '—', l: l.toLowerCase(), d: isNum(v) && isNum(T[k]) && T[k] > 0 ? `${Math.round(v / T[k] * 100)}% of the day’s target` : '' }; })])
    + (F.length ? h3('Food by food') + F.map(food).join('')
        + (isNum(sK) && isNum(m.kcal) && Math.abs(sK - m.kcal) > Math.max(40, m.kcal * .1) ? `<p class="lpm">These foods add up to ${kc(sK)} kcal, but the meal was saved as ${kc(m.kcal)}.</p>` : '')
        + `<p class="lpm">The coach’s estimates.${F.some(f => mic(f).length) ? ' Tap a food for its vitamins and minerals, as a share of the daily target.' : ''}</p>`
      : h3('What you ate') + `<p class="whyp">${esc(arr(m.items).join(', ') || (Array.isArray(m.items) ? '' : m.items) || 'No details were saved.')}</p><p class="lpm">The coach saved only the meal’s total, without values for each food.</p>
        <div class="acts">${waBtn('foods:' + date, toldAt('foods:' + date) ? `✓ Asked ${esc(toldAt('foods:' + date))}` : 'Ask the coach for the breakdown')}</div>`);
}
const micCol = p => !isNum(p) ? 'var(--fill)' : p < 50 ? 'var(--red)' : p < 80 ? 'var(--yellow)' : 'var(--green)';
// The three vitamins and minerals you were shortest on this week, with the food that has them. Every one, day by day, is folded under them.
function microWeek(ds, endDate) {
  const days = []; for (let k = 6; k >= 0; k--) { const d = ymd(addD(pd(endDate), -k)); days.push([d, ds.find(x => x.date === d)?.nutrition || null]); }
  const has = n => MIC.some(([k]) => isNum(n?.micros?.[k])), logged = days.filter(([, n]) => has(n)); if (!logged.length) return '';
  const tg = micGoals(endDate);
  // A day that is still going would pull the average down, so it joins only when it is over.
  const full = logged.filter(([d]) => d < today()), base = full.length ? full : logged;
  const rows = MIC.map(([k, l, u, def, food, kind]) => {
    const t = isNum(tg[k]) ? tg[k] : def;
    const pcts = days.map(([, n]) => isNum(n?.micros?.[k]) ? n.micros[k] / t * 100 : null);
    const a = avg(base.map(([, n]) => n.micros[k])), ap = isNum(a) ? a / t * 100 : null;
    return { k, l, u, t, food, info: kind === 'info', pcts, a, ap };
  }).filter(r => r.pcts.some(isNum));
  rows.sort((x, y) => (x.info - y.info) || ((x.ap ?? 999) - (y.ap ?? 999)));
  const low = rows.filter(r => !r.info && isNum(r.ap) && r.ap < 80), pc = p => p > 200 ? '200%+' : `${Math.round(p)}%`;
  return `<h2>Vitamins &amp; minerals</h2>
  <section class="card mic"><p class="mih">${low.length ? 'What to add. Average of' : '✓ Everything at 80% of the target or more. Average of'} ${plural(base.length, 'logged day')}</p>
    ${low.slice(0, 3).map(r => `<div class="mil"><b>${esc(r.l)}</b><span class="mib"><i style="width:${Math.max(3, Math.min(100, r.ap)).toFixed(1)}%;background:${micCol(r.ap)}"></i></span><em>${Math.round(r.ap)}%</em><small>${esc(r.food)}</small></div>`).join('')}
    ${low.length > 3 ? `<p class="lpm">Also under 80%: ${esc(andList(low.slice(3).map(r => r.l[0].toLowerCase() + r.l.slice(1))))}.</p>` : ''}
    <details class="dfull"${ddKeep('mic')}><summary>All ${rows.length}, day by day</summary>
      <div class="mich"><span></span><div class="micd">${days.map(([d]) => `<i>${esc(fd(d, { weekday: 'narrow' }))}</i>`).join('')}</div><span>average</span></div>
      ${rows.map(r => `<div class="micr"><span class="micl">${esc(r.l)}</span><div class="micd">${r.pcts.map(p => `<i style="background:${r.info && isNum(p) ? 'var(--moved)' : micCol(p)}"></i>`).join('')}</div><span class="mica">${isNum(r.ap) ? pc(r.ap) : '—'}</span></div>`).join('')}
      <div class="lg">${lgd('var(--green)', '80% or more')}${lgd('var(--yellow)', '50 to 80%')}${lgd('var(--red)', 'under 50%')}${lgd('var(--fill)', 'not logged')}${rows.some(r => r.info) ? lgd('var(--moved)', 'sodium') : ''}</div>
      ${rows.some(r => r.info) ? `<p class="lpm">Sodium is only for information: on long or hot sessions you need more, not less.</p>` : ''}
    </details></section>`;
}
// A day ahead: what to eat, how much of it is for the training, and the fuel of its biggest session. Nothing is logged or missing yet.
function foodAhead(x) {
  const T = nutTargets(x), P = Coach.foodPlan(x.nutrition), R = basisRows(x.nutrition?.targets), tr = arr(R).filter(r => r.k === 'train').reduce((a, r) => a + r.v, 0);
  const ss = [...D.sessions, ...later()].filter(s => s.date === x.date && s.status !== 'skipped'), key = [...ss].filter(s => Coach.fuel(s)).sort((a, b) => (b.planned_min || 0) - (a.planned_min || 0))[0], F = key && Coach.fuel(key);
  const M = MAC.filter(([k]) => isNum(T[k])).map(([k, l]) => ({ v: `${Math.round(T[k])} g`, l: l.toLowerCase() }));
  return `<section class="card lf">${P ? `<div class="eb"><div><b>~${kc(P.kcal)}</b><small>kcal to eat</small></div>${tr ? `<div class="est"><b>${kc(tr)}</b><small>of it for training</small></div>` : ''}</div>` : '<p class="ebs">No calorie plan for this day yet.</p>'}${M.length ? figBox(M, 3) : ''}${whyKcal(x)}</section>
  ${ss.length ? `<h2>Sessions</h2><div class="lgrp">${ss.map(s => `<button class="lrow2" data-dd="s:${esc(sesId(s))}">${spIc(s.sport, 1)}<div><b>${esc(titleOf(s))}</b><small>${esc([s.start, quotaTxt(s)].filter(Boolean).join(', '))}</small></div><em>›</em></button>`).join('')}</div>` : ''}
  ${F ? `<h2>Fuel for the ${esc(sword(key))}</h2><div class="fl3">${[['Before', F.before], ['During', F.during], ['After', F.after]].map(([k, v]) => `<div><b>${k}</b><span>${esc(v)}</span></div>`).join('')}</div>` : ''}`;
}
// The last two weeks: does the food follow the training, and how every day ended.
function foodTrend(real, x) {
  const last = real.slice(-14), t = nutTargets(x), tgtB = isNum(t.balance_kcal) ? t.balance_kcal : null, wk = real.filter(d => !nutUnlogged(d.nutrition) && !nutSoFar(d) && !d.empty).slice(-14); if (wk.length < 2) return '';
  const avgB = avg(wk.map(d => nutBal(d.nutrition))), avgP = avg(wk.map(d => d.nutrition.protein_g)), tP = nutTargets({ date: today() }).protein_g, FF = Coach.foodFollow(D, today());
  const say = !FF ? '' : !FF.follows && FF.big < -100 && FF.small > 100 ? `Your food does not follow your training yet. On the days you burn most you end ${kc(-FF.big)} under, on the quiet days ${kc(FF.small)} over. Move some of it to the big days, mostly carbs.` : FF.big < -300 && FF.small < -150 ? 'You end most days under what you burn. That makes recovery harder.' : FF.big > 150 && FF.small > 300 ? 'You end most days over what you burn.' : FF.follows ? 'Your food follows your training: big days and quiet days end about the same.' : '';
  charts.push(['cBal', (W, H) => balSvg(W, H, last, x.date, tgtB)]);
  const st = new Set(last.map(d => nutState(d.nutrition)?.st));
  return `<h2>Last ${last.length} days</h2><section class="card">
    ${figBox(FF ? [{ v: sgn(FF.big), l: `kcal on your ${FF.n} biggest days` }, { v: sgn(FF.small), l: `kcal on your ${FF.n} quietest days` }, ...(avgP != null ? [{ v: `${Math.round(avgP)} g`, l: `protein a day${isNum(tP) ? `, target ${Math.round(tP)}` : ''}` }] : [])] : [{ v: avgB != null ? sgn(avgB) : '—', l: 'kcal a day, on average' }, { v: avgP != null ? `${Math.round(avgP)} g` : '—', l: `protein a day${isNum(tP) ? `, target ${Math.round(tP)}` : ''}` }], FF ? 3 : 0)}
    ${say ? `<p class="lpm">${esc(say)}</p>` : ''}
    <div class="fig bal" id="cBal"><svg role="img" aria-label="Calories eaten minus burned, day by day"></svg></div><div class="lg">${[['deficit', 'var(--moved)', 'Ate less than burned'], ['balanced', 'var(--green)', 'Balanced'], ['surplus', 'var(--bike)', 'Ate more']].filter(([k]) => st.has(k)).map(([, c, l]) => lgd(c, l)).join('')}</div></section>`;
}
function scrFood() {
  const ds = nutView();
  if (!ds.length) return `<h1>Nutrition</h1><div class="card nempty"><svg class="ne" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1-3 4-3 8h3"/></svg><b>No nutrition data yet</b><p>Tell the coach what you eat. Your meals, calories and balance show up here.</p></div>`;
  const i = nutCur(ds), x = ds[i], n = x.nutrition, t = today(), isT = x.date === t, isF = x.date > t, yd = ymd(addD(pd(t), -1)), tm = ymd(addD(pd(t), 1)), M = mealsOf(x), nx = isT ? ds.find(d => d.date === tm) : null, nP = Coach.foodPlan(nx?.nutrition), nS = nx ? D.sessions.filter(s => s.date === tm && s.status === 'planned').map(s => [titleOf(s), quotaTxt(s)].filter(Boolean).join(' ')) : [];
  const day = isT ? 'Today' : x.date === yd ? 'Yesterday' : x.date === tm ? 'Tomorrow' : fd(x.date, { weekday: 'long' }), body = isF ? '' : foodNow(x);
  return `<div class="wnav"><button data-nmove="-1" aria-label="Previous day"${i <= 0 ? ' disabled' : ''}>‹</button><div class="mid"><b>${esc(day)}</b><span class="sub">Nutrition, ${esc(fd(x.date, { day: 'numeric', month: 'long' }))}</span></div><button data-nmove="1" aria-label="Next day"${i >= ds.length - 1 ? ' disabled' : ''}>›</button></div>
  ${isT ? '' : `<button class="lnkb sm wbk" data-nday="${t}">Back to today</button>`}
  ${isF ? foodAhead(x) : `<section class="card lf">${x.empty && !isT ? '<p class="ebs">Nothing was logged on this day. Ask the coach to add it.</p>' : body || '<p class="ebs">Nothing logged yet. Send the coach what you eat, and it shows up here.</p>'}${n.note ? `<p class="lfk">${esc(n.note)}</p>` : ''}${foodActs(x.date)}${whyKcal(x)}</section>`}
  ${M.length ? `<h2>Meals</h2><div class="lgrp">${M.map((m, k) => mealRow(m, x.date, k)).join('')}</div>` : ''}
  ${nP ? `<h2>Tomorrow</h2><div class="lgrp"><button class="lrow2" data-nday="${tm}"><div><b>About ${kc(nP.kcal)} kcal</b><small>${esc([nS.length ? andList(nS) : 'Rest day', isNum(nx.nutrition.targets.carbs_g) ? `${Math.round(nx.nutrition.targets.carbs_g)} g carbs` : ''].filter(Boolean).join(', '))}</small></div><em>›</em></button></div>` : ''}
  ${isF ? '' : safe('micros', () => microWeek(ds.filter(d => d.date <= t), x.date))}
  ${isF ? '' : safe('trend', () => foodTrend(ds.filter(d => d.date <= t), x))}`;
}
// ---------- what stands out ----------
function insightsCard() {
  const own = Coach.patterns(D, today()).some(q => q.id === 'food' && q.state === 'clear'), L = Coach.insights(D, today()).filter(x => !(own && x.id === 'food')), warn = L.filter(x => x.lvl === 'warn').slice(0, 3), good = L.filter(x => x.lvl === 'good').slice(0, warn.length < 3 ? 2 : 1); if (!L.length) return '';
  const row = x => `<details class="ins ${x.lvl}"${ddKeep('ins-' + x.id)}><summary><i aria-hidden="true">${x.lvl === 'good' ? '✓' : '!'}</i><b>${esc(x.title)}</b></summary><div><p>${esc(x.text)}</p>${x.act ? `<p class="do">${esc(x.act)}</p>` : ''}${x.go ? `<a class="lnkb sm" href="#${x.go}">Open Nutrition ›</a>` : x.dd ? `<button class="lnkb sm" data-dd="${esc(x.dd)}">${x.dd.startsWith('s:') ? 'Open the session' : 'See the numbers'} ›</button>` : ''}</div></details>`;
  return `<section class="card insl"><h3 aria-level="2">What stands out</h3>${[...warn, ...good].map(row).join('')}</section>`;
}
// ---------- your patterns ----------
// The card holds only what Coach.patterns calls clear. The questions without an answer are behind the last row, with the numbers so far.
const PLATE = '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1-3 4-3 8h3"/>', PULSE = '<path d="M3 12h4l3-8 4 16 3-8h4"/>', CAL = '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>';
const WEEK7 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], hOf = v => hm(v * 60), clk = v => Coach.toClock(v * 60), pts0 = v => `${Math.round(v)}`, big = v => Math.round(v).toLocaleString('en-US'), kcS = v => `${v < 0 ? '−' : v > 0 ? '+' : ''}${big(Math.abs(v))}`, shr = z => `${Math.round(z.v * z.n)} of ${z.n}`;
// ic, c: the picture, and the colour of what is measured. x, y: how the two numbers of a day are written, xl, yl: their names, f: y with its unit. cols: the kinds of days next to each other. ends: the two groups in words, xr: how round their border is. u: one of them. w: which count.
const PAT = {
  late: { ic: MOON, c: MET.sleep_hours.c, x: clk, xl: 'In bed at', y: hOf, ys: 2, yl: 'Slept', u: 'night', ends: (a, b) => [`In bed by ${a}`, `In bed after ${b}`], w: 'Nights that began between 20:00 and 04:00.' },
  night: { ic: MOON, c: MET.sleep_hours.c, y: hOf, ys: 2, yl: 'Slept', u: 'night', cols: WEEK7.map((_, i) => WEEK7[(i + 6) % 7]), ends: (a, b, q) => [`${Coach.DAYS[(q.k + 6) % 7]} night`, 'Other nights'], w: 'Every night, under the day it began.' },
  train: { ic: MOON, c: MET.sleep_score.c, y: pts0, yl: 'Sleep score', cols: ['Day off', 'Training day'], ends: () => ['After a day off', 'After training'], w: 'A training day has at least 20 minutes of it.' },
  evening: { ic: MOON, c: MET.sleep_score.c, y: pts0, yl: 'Sleep score', cols: ['Done by 19:00', 'After 19:00'], ends: () => ['Done by 19:00', 'After 19:00'], w: 'Training days only, by when the last session ended.' },
  short: { ic: PULSE, c: MET.rhr_bpm.c, x: hOf, xs: 2, xl: 'Slept', y: pts0, yl: 'Resting HR', f: v => `${r1(v)} bpm`, ends: (a, b) => [`Slept under ${a}`, `Slept over ${b}`], w: 'Every morning with a resting heart rate.' },
  big: { ic: PULSE, c: MET.rhr_bpm.c, x: hOf, xs: 1, xl: 'Trained', y: pts0, yl: 'Resting HR', f: v => `${r1(v)} bpm`, ends: (a, b) => ['After the quietest days', `After ${b} or more`], w: 'Every morning, with all training of the day before.' },
  food: { ic: PLATE, c: 'var(--bike)', x: v => big(v * 100), xr: .5, xl: 'Burned, kcal', y: kcS, yl: 'Against the target', f: v => `${kcS(v)} kcal`, ends: (a, b) => [`Burned under ${a}`, `Burned over ${b}`], w: 'Finished days with logged meals.' },
  skip: { ic: CAL, c: 'var(--green)', u: 'session', cols: WEEK7, ends: (a, b, q) => [Coach.DAYS[q.k], 'Other days'], w: 'Planned sessions since the plan began.' },
  hour: { ic: CAL, c: 'var(--green)', u: 'session', cols: ['Before 16:00', 'From 16:00'], ends: () => ['Before 16:00', 'From 16:00'], w: 'Planned sessions since the plan began, by their start.' },
  pace: { ic: SP_PATH.run, c: 'var(--run)', x: hOf, xs: 1, xl: 'Slept', y: v => mss(Math.exp(-v / 100)), yl: `Pace at ${Coach.STEADY.run.hr} bpm`, f: v => `${mss(Math.exp(-v / 100))} /km`, u: 'run', ends: (a, b) => [`Slept under ${a}`, `Slept over ${b}`], w: 'Steady outdoor runs, moved to the same heart rate.' }
};
function patternsCard() {
  const A = Coach.patterns(D, today()), L = A.filter(q => q.state === 'clear'), n = A.length - L.length; if (!L.length) return '';
  return `<section class="card insl pts"><h3 aria-level="2">Your patterns</h3>${L.map(q => `<button class="ins pat" data-dd="ask:${q.id}">${ico(PAT[q.id].ic, PAT[q.id].c, 24)}<span><b>${esc(q.title)}</b><small>${esc(q.text)}</small></span></button>`).join('')}${n ? `<button class="ins pat ask" data-dd="ask:"><span>${plural(n, 'other question')}, no clear answer yet</span></button>` : ''}</section>`;
}
// Every day as a dot, so you see how much it varies. Two measures against each other with the link between them as a line, or kinds of days next to each other with their average.
function cloudSvg(W, H, q, o) {
  const L = 40, R = 10, T = 12, B = 34, iw = W - L - R, ih = H - T - B, P = q.R, ys = P.map(p => p.y), xs = P.map(p => p.x), pad = (a, b) => (b - a) * .06 || 1, n = o.cols?.length, lo = Math.min(...ys) - pad(Math.min(...ys), Math.max(...ys)), hi = Math.max(...ys) + pad(Math.min(...ys), Math.max(...ys)), a = Math.min(...xs), b = Math.max(...xs);
  const Y = v => T + ih - (v - lo) / (hi - lo) * ih, X = n ? (v, i) => L + (v + .5 + ((i * .618) % 1 - .5) * .62) / n * iw : v => L + 6 + (v - a) / (b - a || 1) * (iw - 12), at = P.map((p, i) => [X(p.x, i), Y(p.y)]), lab = (x, y, t, k = 'middle') => `<text x="${x}" y="${y}" fill="var(--ink)" font-size="12" font-weight="700" text-anchor="${k}" stroke="var(--solid)" stroke-width="4" paint-order="stroke">${esc(t)}</text>`;
  const ticks = (p, q, by) => { if (!by) return niceTicks(p, q); const t = []; for (let v = Math.ceil(p / by) * by; v <= q; v += by) t.push(v); return t; }; // by: hours read better in whole twos than in two and a half
  let g = ticks(lo, hi, o.ys).map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--hair)"/><text x="${L - 6}" y="${Y(v) + 4}" fill="var(--faint)" font-size="11" text-anchor="end">${esc(o.y(v))}</text>`).join('');
  g += n ? o.cols.map((c, k) => `<text x="${X(k, .809)}" y="${H - 18}" fill="var(--faint)" font-size="11" text-anchor="middle">${esc(c)}</text>`).join('') : ticks(a, b, o.xs).map(v => `<text x="${X(v)}" y="${H - 18}" fill="var(--faint)" font-size="11" text-anchor="middle">${esc(o.x(v))}</text>`).join('') + `<text x="${L + iw / 2}" y="${H - 3}" fill="var(--faint)" font-size="11" text-anchor="middle">${esc(o.xl)}</text>`;
  P.forEach((p, i) => { g += `<circle cx="${at[i][0].toFixed(1)}" cy="${at[i][1].toFixed(1)}" r="3.5" fill="${n > 2 && p.x !== q.k ? 'var(--mute)' : o.c}" opacity=".5"/>`; });
  if (n) for (let k = 0; k < n; k++) { const m = avg(P.filter(p => p.x === k).map(p => p.y)); if (!isNum(m)) continue; const x = L + (k + .5) / n * iw, w = iw / n * .36; g += `<line x1="${x - w}" x2="${x + w}" y1="${Y(m)}" y2="${Y(m)}" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round"/>${lab(x, Y(m) - 8, o.y(m))}`; }
  else { const mx = avg(xs), my = avg(ys), v = x => my + (x - mx) * q.gap; g += `<line x1="${X(a)}" x2="${X(b)}" y1="${Y(v(a))}" y2="${Y(v(b))}" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round"/>`; }
  HIT = { T, B: T + ih, x: at.map(p => p[0]), y: at.map(p => p[1]), rows: P.map((p, i) => ({ t: fd(p.d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }), dd: 'day:' + p.d, v: [...(n ? [] : [{ c: 'var(--mute)', l: o.xl, v: o.x(p.x), y: null }]), { c: o.c, l: o.yl, v: (o.f || o.y)(p.y), y: at[i][1] }] })) };
  return g;
}
const WHYNOT = { chance: () => 'Could still be chance.', small: () => 'No difference that matters.', few: q => `${q.have} of ${q.need} ${PAT[q.id].u || 'day'}s so far.` };
function ddAsk(id) {
  const A = Coach.patterns(D, today()), q = A.find(x => x.id === id), o = PAT[id], tries = big(Coach.ASK.deals);
  if (!q) return ddH('No clear answer yet', `The app puts the same ${A.length} questions to your days. These have no answer to act on so far.`) + `<div class="lgrp">${A.filter(x => x.state !== 'clear').map(x => askRow(ico(PAT[x.id].ic, 'var(--mute)', 24), x.q, [x.text, WHYNOT[x.state](x)].filter(Boolean).join(' '), x.state === 'few' ? null : 'ask:' + x.id)).join('')}</div>`;
  const yes = q.state === 'clear', day = o.u || 'day'; if (q.state === 'few') return ddH(esc(q.q)) + `<div class="empty">${WHYNOT.few(q)}</div>`;
  const edge = z => { const r = o.xr || 1 / 12; return o.x ? o.x(Math.round(z.x / r) * r) : null; }, E = o.ends(edge(q.lo), edge(q.hi), q), f = z => q.share ? shr(z) : (o.f || o.y)(z.v), count = k => ['done', 'skipped'].map((_, s) => q.R.filter(r => r.x === k && r.y === 1 - s).length), N = o.cols?.map((_, k) => count(k));
  const often = q.hits === 0 ? 'never came up' : q.hits === 1 ? 'came up only once' : `came up ${q.hits} times`;
  return ddH(esc(yes ? q.title : q.q), `${plural(q.n, day)} since ${fd(q.R.map(r => r.d).sort()[0], { day: 'numeric', month: 'long' })}`)
    + figBox([[q.lo, E[0]], [q.hi, E[1]]].map(([z, l]) => ({ v: f(z), l })))
    + ddc((W, H) => q.share ? stackSvg(W, H, o.cols, [{ l: 'Done', color: 'var(--green)', vals: N.map(c => c[0]) }, { l: 'Skipped', color: 'var(--mute)', vals: N.map(c => c[1]) }], [], { fmt: v => `${v}`, whole: true }) : cloudSvg(W, H, q, o), q.share ? 190 : 250)
    + `<div class="lg">${q.share ? lgb('var(--green)', 'Done') + lgb('var(--mute)', 'Skipped') : lgd(o.c, `${o.yl}, one dot a ${day}`) + lgi('var(--ink)', o.cols ? 'Average' : 'The link')}</div>`
    + (yes ? '' : `<p class="sub">${esc(q.text)} ${WHYNOT[q.state](q)}</p>`) + (yes && q.act ? h3('What to do') + `<p class="sub">${esc(q.act)}</p>` : '')
    + h3('How sure is this?') + `<p class="sub">The app dealt your own numbers out again at random, ${tries} times. A link this strong ${often}.${yes ? ' So it is very likely real. It still shows only what goes together on your days, not what causes it.' : q.state === 'chance' ? ' That is too often to trust it.' : ' And the difference is too small to act on.'}</p>`
    + h3('How it is worked out') + `<p class="sub">${esc(o.w)} They are compared only with others of the same four weeks, so a change of season or of fitness does not count. Because ${A.length} questions are asked, a pattern has to be rarer than usual before it is shown.</p>`;
}
// ---------- fitness at one heart rate ----------
const STD = { run: { t: 'Run pace at 150 bpm', u: '/km', f: v => mss(v), up: 'faster', dn: 'slower' }, bike: { t: 'Bike power at 130 bpm', u: 'W', f: v => `${Math.round(v)}`, up: 'more power', dn: 'less power' } };
const steadyPts = (sp, from) => D.sessions.filter(s => s.sport === sp && s.date >= from && s.date <= today()).map(s => ({ s, v: Coach.atHr(D, s) })).filter(p => isNum(p.v));
// Each steady session as a dot, and the two periods being compared as level lines, so the chart shows the same numbers as its title.
function steadySvg(W, H, P, sp) {
  const S = STD[sp], t = today(), vals = P.map(p => p.v), f = v => `${S.f(v)} ${S.u}`, x = Coach.steadyTrend(D, sp, t), col = sc(sp);
  const per = (from, to, v) => P.map(p => p.s.date > ymd(addD(pd(t), -from)) && p.s.date <= ymd(addD(pd(t), -to)) ? v : null);
  const ser = [{ l: 'This session', f, vals, color: col, line: false, dots: true, r: 3, dop: .55 }];
  if (!x || P.length > 24) ser.push({ l: 'Average of 5', f, vals: rollAvg(vals, 5), color: col, w: x ? 1.5 : 2.5, op: x ? .45 : 1, end: !x });
  if (x) ser.push({ l: '8 weeks before', f, vals: per(84, 28, x.before), color: 'var(--mute)', w: 3, end: true }, { l: 'Last 4 weeks', f, vals: per(28, 0, x.now), color: col, w: 4, end: true });
  return lineSvg(W, H, P.map(p => p.s.date), ser, { inv: sp === 'run', fmt: S.f, dd: P.map(p => 's:' + sesId(p.s)), titles: P.map(p => `${fd(p.s.date, { day: 'numeric', month: 'short', year: '2-digit' })} · ${titleOf(p.s)}`) });
}
const steadyLg = (sp, x) => lgd(sc(sp), sp === 'run' ? 'Each steady run' : 'Each steady ride') + (x ? lgi(sc(sp), 'Last 4 weeks') + lgi('var(--mute)', '8 weeks before') : lgi(sc(sp), 'Average of 5'));
const steadyWord = (sp, x) => !x ? '' : Math.abs(x.pct) < 1.5 ? 'about the same' : `${Math.abs(x.pct)}% ${x.pct > 0 ? STD[sp].up : STD[sp].dn}`;
function ddSteady(sp) {
  const S = STD[sp]; if (!S) return '<div class="empty">Nothing to show.</div>';
  const t = today(), P = steadyPts(sp, ymd(addD(pd(t), -365))), x = Coach.steadyTrend(D, sp, t);
  if (P.length < 3) return ddH(esc(S.t), '', sc(sp)) + `<div class="empty">Needs a few more steady ${sp === 'run' ? 'outdoor runs' : 'rides with power'}.</div>`;
  const per = (from, to, w) => D.sessions.filter(s => s.sport === sp && s.date > ymd(addD(pd(t), -from)) && s.date <= ymd(addD(pd(t), -to))).reduce((a, s) => a + doneMin(s), 0) / w, vNow = per(28, 0, 4), vOld = per(84, 28, 8);
  return ddH(esc(S.t), 'Your steady sessions, moved to the same heart rate', sc(sp))
    + (x ? '<div class="wrapst">' + sts([st('Last 4 weeks', `${S.f(x.now)} ${S.u}`, null, plural(x.n, 'session')), st('8 weeks before', `${S.f(x.before)} ${S.u}`, null, plural(x.nb, 'session')), st('Change', Math.abs(x.pct) < 1.5 ? 'Same' : `${Math.abs(x.pct)}%`, null, Math.abs(x.pct) < 1.5 ? 'Less than 1.5% apart' : `<b class="${x.n < 3 ? '' : x.pct > 0 ? 'up' : 'dn'}">${x.pct > 0 ? S.up : S.dn}</b>${x.n < 3 ? '. Few sessions, so wait before you trust it' : x.pct > 0 ? '. Fitter at the same effort' : '. Less fit, tired, or hot days'}`)]) + '</div>' : '<p class="sub">Needs two steady sessions in the last 4 weeks and two in the 8 weeks before to compare.</p>')
    + h3('Last 12 months') + ddc((W, H) => steadySvg(W, H, P, sp), 200) + `<div class="lg">${steadyLg(sp, x)}<span>Higher = fitter</span></div>`
    + h3('What else changed') + `<p class="sub">You ${sp === 'run' ? 'ran' : 'rode'} ${hm(vNow)} a week in the last 4 weeks, and ${hm(vOld)} a week in the 8 weeks before.${vNow < vOld * .8 ? ' Less training usually explains a drop like this.' : ''}</p>`
    + h3('How it is worked out') + `<p class="sub">Speed and power rise in step with heart rate above rest. Each steady session is moved along that line to ${Coach.STEADY[sp].hr} bpm, so a harder day does not look like better fitness. ${sp === 'run' ? 'Treadmill and trail runs, intervals and tests are left out.' : 'Only rides with power count. Intervals and tests are left out.'}</p>`
    + h3('Sessions') + P.slice(-15).reverse().map(p => sesRow(p.s, `${S.f(p.v)} ${S.u}`)).join('');
}
// ---------- efficiency: more for the same effort ----------
const EFFI = {
  swim: { t: 'Swim: pace and SWOLF', one: 'swim', col: 'var(--swim)', P: [['v', 'Pace', v => `${mss(v)} /100m`, mss, true], ['swolf', 'SWOLF /50 m', v => `${Math.round(v)}`, v => `${Math.round(v)}`, true], ['strokes', 'Strokes /50 m', v => `${r1(v)}`, v => `${r1(v)}`, true]], up: 'faster', dn: 'slower' },
  bike: { t: 'Bike: watts per heartbeat', one: 'easy ride', col: 'var(--bike)', P: [['v', 'Efficiency Factor', v => v.toFixed(2), v => v.toFixed(2), false]], up: 'better', dn: 'lower' },
  run: { t: 'Run: metres per heartbeat', one: 'easy run', col: 'var(--run)', P: [['v', 'Metres per beat', v => `${v.toFixed(2)} m`, v => v.toFixed(2), false]], up: 'better', dn: 'lower' }
};
const testMarks = (sp, from, t) => arr(D.tests).filter(x => x && TEST_SPORT[x.test] === sp && pd(x.done) && x.done >= from && x.done <= t).map(x => ({ k: x.test, d: x.done.slice(0, 10) }));
// Panels under each other on one time axis. Up is better in every panel. Dots are sessions (or weeks), the bold line is the
// average of the 4 weeks up to that day; it breaks where there were no sessions for more than 4 weeks.
function effSvg(W, H, sp, from, t, one) {
  const E = one ? { ...EFFI[sp], P: EFFI[sp].P.slice(0, 1) } : EFFI[sp], all = Coach.effPoints(D, sp, t), L = 36, R = 10, T = one ? 22 : 30, B = 22, gap = 24, iw = W - L - R, n = E.P.length, ph = (H - T - B - gap * (n - 1)) / n;
  const dn = d => Math.round((pd(d) - pd(from)) / 864e5), span = Math.max(1, dn(t)), X = d => L + Math.min(1, Math.max(0, dn(d) / span)) * iw;
  let pts = all.filter(p => p.date >= from).map(p => ({ d: p.date, p, dd: 's:' + sesId(p.s), t: `${fd(p.date, { day: 'numeric', month: 'short', year: '2-digit' })} · ${titleOf(p.s)}`, at: p.date }));
  if (sp === 'bike') { // rides are few, so one point per week
    const wk = {}; for (const x of pts) { const d = pd(x.d), k = ymd(addD(d, -d.getDay())); (wk[k] = wk[k] || []).push(x); }
    pts = Object.entries(wk).map(([k, v]) => ({ d: v[v.length - 1].d, at: v[v.length - 1].d, p: { v: avg(v.map(x => x.p.v)) }, dd: v.length === 1 ? v[0].dd : 'eff:bike', t: `Week of ${fd(k, { day: 'numeric', month: 'short', year: '2-digit' })} · ${plural(v.length, 'ride')}` }));
  }
  if (!pts.length) { HIT = null; return `<text x="${W / 2}" y="${H / 2}" fill="var(--faint)" text-anchor="middle" font-size="13">No ${E.one}s in this range</text>`; }
  let g = ''; const rows = pts.map(x => ({ t: x.t, dd: x.dd, v: [] })), path = (a, w, op) => { let d = '', last = null; for (const [x, y, dt] of a) { d += `${last == null || dt - last > 28 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`; last = dt; } return `<path d="${d}" fill="none" stroke="${E.col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" opacity="${op}"/>`; };
  E.P.forEach(([k, name, f, ax, inv], i) => {
    const y0 = T + i * (ph + gap), P = pts.map((x, j) => ({ ...x, j, v: x.p[k], a: Coach.effAvg(all, x.at, k) })).filter(x => isNum(x.v)); if (!P.length) return;
    const css = sp === 'swim' && k === 'v' && isNum(D.zones?.swim?.css_s_per_100) ? D.zones.swim.css_s_per_100 : null, vs = P.flatMap(x => [x.v, x.a]).concat(css ?? []).filter(isNum);
    let lo = Math.min(...vs), hi = Math.max(...vs); const pad = (hi - lo) * .12 || (hi * .03); lo -= pad; hi += pad;
    const Y = v => inv ? y0 + (v - lo) / (hi - lo) * ph : y0 + ph - (v - lo) / (hi - lo) * ph;
    // Two-decimal numbers get steps that two decimals can show.
    const stp = sp !== 'swim' && [.01, .02, .05, .1, .2, .5, 1].find(x => (hi - lo) / x <= 5), tk = stp ? Array.from({ length: 6 }, (_, j) => (Math.ceil(lo / stp) + j) * stp).filter(v => v <= hi) : niceTicks(lo, hi, 3);
    g += tk.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${Y(v) + 4}" fill="var(--faint)" font-size="11" text-anchor="end">${esc(ax(v))}</text>`).join('');
    if (n > 1) g += `<text x="${L}" y="${y0 - 6}" fill="var(--mute)" font-size="12" font-weight="600">${esc(name)}</text>`;
    if (css) g += `<line x1="${L}" x2="${W - R}" y1="${Y(css)}" y2="${Y(css)}" stroke="var(--yellow)" stroke-dasharray="4 4" stroke-width="1.5" opacity=".8"/>`;
    if (sp === 'bike') g += path(P.map(x => [X(x.d), Y(x.v), dn(x.d)]), 1.2, .5);
    g += P.map(x => `<circle cx="${X(x.d).toFixed(1)}" cy="${Y(x.v).toFixed(1)}" r="3.5" fill="${E.col}" opacity=".5"/>`).join('') + path(P.map(x => [X(x.d), Y(x.a), dn(x.d)]), 2.5, 1);
    const e = P[P.length - 1], ex = X(e.d), ey = Y(e.a);
    g += `<circle cx="${ex}" cy="${ey}" r="4" fill="${E.col}" stroke="var(--solid)" stroke-width="2"/><text x="${ex}" y="${ey - 9 < y0 + 6 ? ey + 18 : ey - 9}" fill="var(--ink)" stroke="var(--solid)" stroke-width="4" paint-order="stroke" font-size="12" font-weight="700" text-anchor="${ex > W - 50 ? 'end' : 'middle'}">${esc(ax(e.a))}</text>`;
    for (const x of P) rows[x.j].v.push({ c: E.col, l: name, v: f(x.v), y: Y(x.v) }, { c: 'var(--ink)', l: '4-week average', v: f(x.a), y: null });
  });
  for (const m of testMarks(sp, from, t)) { const x = X(m.d), far = x > W - 46; g += `<line x1="${x}" x2="${x}" y1="13" y2="${H - B}" stroke="var(--ink)" stroke-dasharray="2 4" stroke-width="1.2" opacity=".55"/><path d="M${x - 4},${H - B + 5}l4,-6l4,6z" fill="var(--ink)"/><text x="${far ? x - 5 : x + 5}" y="14" fill="var(--ink)" stroke="var(--solid)" stroke-width="3" paint-order="stroke" font-size="11" font-weight="600" text-anchor="${far ? 'end' : 'start'}">${m.k}</text>`; }
  for (let k = 0, m = W < 520 ? 3 : 5; k < m; k++) { const d = ymd(addD(pd(from), Math.round(k / (m - 1) * span))); g += `<text x="${X(d)}" y="${H - 3}" fill="var(--faint)" font-size="11" text-anchor="${k === 0 ? 'start' : k === m - 1 ? 'end' : 'middle'}">${esc(fd(d, { day: 'numeric', month: 'short', ...(span > 400 ? { year: '2-digit' } : {}) }))}</text>`; }
  HIT = { T, B: H - B, x: pts.map(x => X(x.d)), rows };
  return g;
}
const effLg = (sp, from, t) => lgd(EFFI[sp].col, sp === 'bike' ? 'Each week' : `Each ${EFFI[sp].one}`) + lgi(EFFI[sp].col, '4-week average') + (sp === 'swim' && isNum(D.zones?.swim?.css_s_per_100) ? lgi('var(--yellow)', `CSS ${mss(D.zones.swim.css_s_per_100)}`, 1) : '') + (testMarks(sp, from, t).length ? '<span>▲ Test day</span>' : '');
const effWord = (sp, x) => x.pct == null ? '' : Math.abs(x.pct) < 1.5 ? 'about the same' : `${Math.abs(x.pct)}% ${x.pct > 0 ? EFFI[sp].up : EFFI[sp].dn}`;
const effCls = x => x.pct == null || Math.abs(x.pct) < 1.5 || x.n < 3 || x.nb < 3 ? 'eq' : x.pct > 0 ? 'up' : 'dn'; // too few sessions to call it good or bad: grey
const EFF_H = { swim: 380, bike: 200, run: 200 }; // height of the chart in the sheet
function ddEff(sp) {
  const E = EFFI[sp]; if (!E) return '<div class="empty">Nothing to show.</div>';
  const t = today(), P = Coach.effPoints(D, sp, t); if (!P.length) return ddH(E.t, '', E.col) + `<div class="empty">No ${E.one}s with the data this needs yet.</div>`;
  const yr = ymd(addD(pd(t), -364)), from = P[0].date > yr ? P[0].date : yr, cap = Coach.capOf(D, sp, t), X = E.P.map(([k, name, f]) => ({ name, f, x: Coach.effTrend(P, sp, t, k) })), x = X[0].x;
  const how = {
    swim: `Every pool swim of ${Coach.EFF.swimMin * 1000} m or more. Pace is moving time only: rests at the wall are left out when the laps are synced. SWOLF is seconds plus strokes for one length, so lower is better. Your pools are not the same length, so SWOLF and strokes are counted per 50 m. In a 50 m pool they are Garmin’s own numbers. Open water is left out.`,
    bike: `Average watts divided by average heart rate (Efficiency Factor), on easy rides of ${Coach.EFF.bikeMin} minutes or more${isNum(cap) ? `, up to ${cap} bpm` : ''}. Warm-up and cool-down laps are left out when the laps are synced. Older rides have no laps, so there the whole ride counts. Rides without power are left out.`,
    run: `Metres per minute divided by average heart rate, on easy runs of ${Coach.EFF.runMin} minutes or more${isNum(cap) ? `, up to ${cap} bpm` : ''}, the easy limit on the day of the run. Treadmill runs, trail runs, intervals and tests are left out.`
  }[sp];
  const extra = p => sp === 'swim' ? `${mss(p.v)}${isNum(p.swolf) ? ` · ${Math.round(p.swolf)}` : ''}${isNum(p.strokes) ? ` · ${r1(p.strokes)}` : ''}` : `${p.v.toFixed(2)}${sp === 'bike' && p.laps ? ' *' : ''}`;
  const odd = sp === 'swim' ? Coach.oddSwims(Coach.effPoints(D, sp, t, true)) : [];
  return ddH(E.t, sp === 'swim' ? 'Every pool swim' : 'The same effort, over time', E.col)
    + (X.length > 1 ? `<table class="cmp"><thead><tr><th></th><th>Last 4 weeks</th><th>8 weeks before</th><th>Change</th></tr></thead><tbody>${X.map(r => `<tr style="white-space:nowrap"><td>${esc(r.name)}</td><td><b>${isNum(r.x.now) ? esc(r.f(r.x.now).replace(' /100m', '')) : '—'}</b></td><td>${isNum(r.x.before) ? esc(r.f(r.x.before).replace(' /100m', '')) : '—'}</td><td><span class="${effCls(r.x)}">${r.x.pct == null ? '—' : Math.abs(r.x.pct) < 1.5 ? 'same' : `${Math.abs(r.x.pct)}% ${r.x.pct > 0 ? 'better' : 'worse'}`}</span></td></tr>`).join('')}</tbody></table>`
      : '<div class="wrapst">' + sts([st('Last 4 weeks', isNum(x.now) ? X[0].f(x.now) : null, null, plural(x.n, E.one)), st('8 weeks before', isNum(x.before) ? X[0].f(x.before) : null, null, plural(x.nb, E.one)), st('Change', x.pct == null ? null : Math.abs(x.pct) < 1.5 ? 'Same' : `${Math.abs(x.pct)}%`, null, x.pct == null ? 'Needs 2 in each period' : Math.abs(x.pct) < 1.5 ? 'Less than 1.5% apart' : `<b class="${effCls(x)}">${x.pct > 0 ? E.up : E.dn}</b>`)]) + '</div>')
    + (x.n < 4 || x.nb < 4 ? `<p class="sub">${plural(x.n, E.one)} against ${x.nb}. With so few, one odd day moves the average, so read the direction over months.</p>` : '')
    + h3('Last 12 months') + ddc((W, H) => effSvg(W, H, sp, from, t), EFF_H[sp] + 20) + `<div class="lg">${effLg(sp, from, t)}<span>Up = better</span></div>`
    + h3('How it is worked out') + `<p class="sub">${how}</p>` + (sp === 'swim' ? '' : `<p class="sub">Heat, poor sleep and caffeine raise the heart rate and lower the number. Pushing a little harder raises it. ${sp === 'run' ? 'Run pace at 150 bpm' : 'Bike power at 130 bpm'} corrects for that. <span class="lk" style="color:var(--tint)"${ddA('steady:' + sp)}>See it ›</span></p>`)
    + (odd.length ? h3('Left out') + '<p class="sub">Pace and strokes are both far above your usual, which happens when the watch is set to a shorter pool than the real one.</p>' + odd.map(p => sesRow(p.s, extra(p))).join('') : '')
    + h3(sp === 'swim' ? 'Swims · pace, SWOLF, strokes' : 'Sessions') + P.slice(-20).reverse().map(p => sesRow(p.s, extra(p))).join('') + (sp === 'bike' && P.slice(-20).some(p => p.laps) ? '<p class="sub">* Worked out from the laps.</p>' : '');
}

// ---------- easy against hard ----------
const EFF = [['easy', 'Easy', 'var(--green)'], ['steady', 'Steady', 'var(--yellow)'], ['hard', 'Hard', 'var(--red)']];
const effortBar = E => `<div class="eff" role="img" aria-label="${EFF.map(([k, l]) => `${l} ${E.pct[k]}%`).join(', ')}">${EFF.filter(([k]) => E.pct[k]).map(([k, , c]) => `<i style="flex:${E.pct[k]};background:${c}"></i>`).join('')}</div><div class="lg">${EFF.map(([k, l, c]) => `<span><i class="dt" style="background:${c}"></i>${l} <b>${E.pct[k]}%</b> ${hm(E[k])}</span>`).join('')}</div>`;
function ddEffort() {
  const t = today(), at = n => ymd(addD(pd(t), -n)), A = Coach.effortSplit(D, at(27), t), B = Coach.effortSplit(D, at(83), at(28)), capR = Coach.capOf(D, 'run', t), capB = Coach.capOf(D, 'bike', t);
  const z4 = sp => Coach.zonesAt(D, sp, t).hr?.z4?.[0];
  if (!A && !B) return ddH('Easy and hard time') + '<div class="empty">Needs three runs or rides with heart rate.</div>';
  return ddH('Easy and hard time', 'Runs and rides, by heart rate') + (A ? h3(`Last 4 weeks · ${plural(A.n, 'session')}`) + effortBar(A) : '') + (B ? h3(`The 8 weeks before · ${plural(B.n, 'session')}`) + effortBar(B) : '')
    + h3('Why it matters') + '<p class="sub">Most endurance gains come from a lot of easy time and a little hard time. In this part of the plan about 80% should be easy. Easy days that turn steady cost recovery and leave less for the hard days.</p>'
    + h3('What counts') + `<p class="sub">Easy: up to ${[isNum(capR) ? `${capR} bpm running` : '', isNum(capB) ? `${capB} bpm riding` : ''].filter(Boolean).join(', ')}. Hard: from zone 4 up${isNum(z4('run')) ? ` (${z4('run')} bpm running${isNum(z4('bike')) ? `, ${z4('bike')} riding` : ''})` : ''}. Steady is in between. Lap by lap when the laps are synced, else from the session’s average. These are today’s zones; each session is judged by the zones of its own day.</p>`;
}

// ---------- history ----------
// Every session since the first one: a month calendar, personal records, and a list you can search and filter.
const HS = { m: null, q: '', sp: '', n: 30 }; // month shown, search text, sport, rows shown
function histMonth() {
  const t = today(), first = D.sessions[0]?.date || t, m = HS.m || t.slice(0, 7), a = pd(m + '-01'), days = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate();
  const last = (D.sessions[D.sessions.length - 1]?.date || t) > t ? D.sessions[D.sessions.length - 1].date : t;
  const by = {}; D.sessions.forEach(s => { if (s.date.slice(0, 7) === m) (by[s.date] ??= []).push(s); });
  const done = Object.values(by).flat().filter(s => s.status === 'done'), per = {}; done.forEach(s => { per[s.sport] = (per[s.sport] || 0) + timeMin(s); }); const xm = done.reduce((x, s) => x + extraMin(s), 0);
  const step = k => ymd(new Date(a.getFullYear(), a.getMonth() + k, 1)).slice(0, 7);
  const cells = Array(a.getDay()).fill('<span></span>').concat(Array.from({ length: days }, (_, i) => { const d = `${m}-${String(i + 1).padStart(2, '0')}`, L = by[d] || [], say = L.map(s => `${titleOf(s)} ${s.status}`).join(', ') || 'no sessions';
    return `<span class="${d === t ? 'now' : ''}${L.length ? ' has' : ''}"${L.length || d <= t ? ddA('day:' + d) : ''} aria-label="${esc(`${fd(d)}: ${say}`)}"><b>${i + 1}</b><em>${L.slice(0, 4).map(s => `<i class="${s.status === 'done' ? 'dn1' : s.status === 'skipped' ? 'sk1' : 'pl1'}" style="--s:${sc(s.sport)}"></i>`).join('')}</em></span>`; }));
  return `<div class="wnav"><button data-hm="${step(-1)}" aria-label="Previous month"${step(-1) < first.slice(0, 7) ? ' disabled' : ''}>‹</button><div class="mid"><b>${esc(a.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }))}</b><span class="sub">${done.length ? `${hm(done.reduce((x, s) => x + doneMin(s), 0))} in ${plural(done.filter(s => !isExtra(s)).length, 'session')}${xm ? ` · + ${hm(xm)} extra` : ''}` : 'No sessions done'}</span></div><button data-hm="${step(1)}" aria-label="Next month"${step(1) > last.slice(0, 7) ? ' disabled' : ''}>›</button></div>
  <section class="card"><div class="cal hd">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<small>${x}</small>`).join('')}</div><div class="cal">${cells.join('')}</div>
    ${Object.keys(by).length ? `<div class="lg">${SPORTS.filter(k => k in per).map(k => `<span><i class="dt" style="background:${sc(k)}"></i>${esc(SPORT_WORD[k])} ${k === 'rings' ? `${done.filter(s => s.sport === k).length}×` : hm(per[k])}</span>`).join('')}${Object.values(by).flat().some(s => s.status === 'planned') ? '<span><i class="pl1" style="--s:var(--mute)"></i>Planned</span>' : ''}${Object.values(by).flat().some(s => s.status === 'skipped') ? '<span><i class="sk1"></i>Skipped</span>' : ''}</div>` : ''}</section>`;
}
function histRecords() {
  const R = Coach.records(D); if (!R.list.length) return '';
  const new30 = s => s.date > ymd(addD(pd(today()), -30));
  return `<h2>Records</h2>${['run', 'bike', 'swim'].map(sp => { const L = R.list.filter(r => r.sport === sp); return L.length ? `<section class="card recs"><span class="chip" style="--c0:${sc(sp)}">${spIc(sp)}${esc(SPORT_NAME[sp])}</span>
    ${L.map(r => `<div class="rec1"${ddA('s:' + sesId(r.s))}><span>${esc(r.label.replace(/^(Fastest|Highest power|Longest)( run| swim)?/, (m, w) => w))}</span><b>${esc(r.text)}</b><small>${esc(fd(r.s.date, { day: 'numeric', month: 'short', year: 'numeric' }))}${new30(r.s) ? ' <em>New</em>' : ''}</small></div>`).join('')}</section>` : ''; }).join('')}
  ${R.week ? `<p class="sub" style="margin:10px 2px 0">Biggest week: <b>${hm(R.week.min)}</b>, week of ${esc(fd(R.week.start, { day: 'numeric', month: 'short', year: 'numeric' }))}. Speeds are averages over the whole session, without treadmill runs.</p>` : ''}`;
}
function histList() {
  const t = today(), q = HS.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const seen = s => `${s.title || ''} ${SPORT_WORD[s.sport] || ''} ${s.status} ${fd(s.date, { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}`.toLowerCase(), all = x => q.every(w => x.includes(w));
  const L = D.sessions.filter(s => s.date <= t && (s.status === 'done' || s.status === 'skipped') && (!HS.sp || s.sport === HS.sp) && all(`${seen(s)} ${s.review?.headline || ''}`.toLowerCase())).reverse();
  if (!L.length) return `<div class="empty">Nothing found${HS.q ? ` for “${esc(HS.q)}”` : ''}${HS.sp ? ` in ${esc(SPORT_WORD[HS.sp])}` : ''}.<p style="margin:12px 0 0"><button class="btn ghost" data-hclear>Show all sessions</button></p></div>`;
  let m = ''; const rows = L.slice(0, HS.n).map(s => { const k = s.date.slice(0, 7), h = k !== m ? `<h3 class="hmo">${esc(pd(s.date).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }))}</h3>` : ''; m = k; return h + histRow(s, q.length && !all(seen(s)) ? s.review.headline : ''); }).join('');
  return `<p class="sub" role="status">${plural(L.length, 'session')}${HS.q || HS.sp ? ' found' : ''}</p>${rows}${L.length > HS.n ? `<p style="text-align:center;margin:16px 0 0"><button class="btn ghost" data-hmore>Show ${Math.min(30, L.length - HS.n)} more</button></p>` : ''}`;
}
// One session in a list: date, name, and the two numbers that matter for that sport.
function histRow(s, why) {
  const a = s.actual || {}, done = s.status === 'done', bits = !done ? [] : [isStrength(s) ? 'Done' : lenTxt(s), isNum(a.km) && s.sport !== 'bike' ? smFmt(s.sport, 'km', a.km) : '', s.sport === 'bike' ? (isNum(a.avg_power) ? `${Math.round(a.avg_power)} W` : isNum(a.km) ? `${r1(a.km)} km` : '') : isStrength(s) ? (isNum(a.avg_hr) ? `${Math.round(a.avg_hr)} bpm` : '') : Coach.indoorRun(s) ? 'treadmill' : smFmt(s.sport, 'pace', paceOf(s))].filter(Boolean);
  return `<div class="hr1"${ddA('s:' + sesId(s))}><span class="hd1"><b>${pd(s.date).getDate()}</b><small>${esc(fd(s.date, { weekday: 'short' }))}</small></span><span class="ht1"><b>${icoTitle(s)}${star(s)}</b><small>${done ? esc(bits.join(' · ')) : 'Skipped'}</small>${why ? `<small>Coach: ${esc(why)}</small>` : ''}</span>${done && (s.review || s.grade) ? resPill(s) : ''}</div>`;
}
function scrHistory() {
  return `<p style="margin:0"><a class="sub back" href="#trends">‹ Progress</a></p><h1>History</h1><p class="h1s">${plural(D.sessions.filter(s => s.status === 'done').length, 'session')} since ${esc(fd(D.sessions[0]?.date, { month: 'long', year: 'numeric' }))}</p>
  <div class="cols"><div>${safe('calendar', histMonth)}
  ${safe('records', histRecords)}</div>
  <div><h2>All sessions</h2>
  <input id="hq" type="search" placeholder="Search: long run, trail, October…" aria-label="Search sessions" autocomplete="off" value="${esc(HS.q)}">
  <div class="opt hsp" role="group" aria-label="Sport">${['', ...SPORTS.filter(k => D.sessions.some(s => s.sport === k))].map(k => `<button data-hsp="${k}" aria-pressed="${HS.sp === k}">${k ? esc(SPORT_NAME[k]) : 'All'}</button>`).join('')}</div>
  <div id="hlist">${safe('list', histList)}</div></div></div>`;
}
document.addEventListener('input', e => { if (e.target.id !== 'hq') return; HS.q = e.target.value; HS.n = 30; $('#hlist').innerHTML = safe('list', histList); });

// ---------- messages to the coach ----------
// A few taps build one short message to paste into the coach's chat. Nothing is sent from here and the training data is
// not changed: the answers stay on this phone, for today only.
const PAIN = ['Knee', 'Calf', 'Achilles', 'Foot', 'Hip', 'Hamstring', 'Lower back', 'Shoulder', 'Neck', 'Other'];
const TELL_HINT = { run: 'For example: treadmill pace 6:00 /km', bike: 'For example: the last 10 minutes were hard', swim: 'For example: goggles leaked, stroke felt smooth', rings: 'For example: 5 supersets, 3 rounds, last one hard', hike: 'For example: 600 m of climbing, heavy backpack', climb: 'For example: 8 routes, forearms tired', mobility: 'For example: hips still tight on the left' };
const isFood = k => /^food(:|$)/.test(k);
const tellKey = k => k.startsWith('s:') ? k.slice(2) : k;
const tellState = k => { const a = keep.get('im_tell'); return a?.day === today() && a.f?.[k] ? a.f[k] : {}; };
const tellSave = (k, f) => { const a = keep.get('im_tell'), b = a?.day === today() ? a : { day: today(), f: {} }; b.f[k] = f; keep.set('im_tell', b); };
// When a message was copied or shared today: "14:20", else null.
const toldAt = k => { const a = keep.get('im_told'); return a?.day === today() ? a.at?.[k] || null : null; };
function toldNow(k) { const a = keep.get('im_told'), b = a?.day === today() ? a : { day: today(), at: {} }; b.at[k] = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); keep.set('im_told', b); }
// Meals logged in the last three weeks, most frequent first, so a repeat takes one tap.
function knownMeals() {
  const t = today(), m = {};
  for (const x of D.daily) if (x.date > ymd(addD(pd(t), -21)) && x.date <= t) for (const e of arr(x.nutrition?.meals)) {
    const txt = String(e?.items || e?.name || '').trim(); if (!txt || txt.length > 90) continue;
    const k = txt.toLowerCase(); (m[k] ??= { n: 0, txt, last: '' }).n++; if (x.date >= m[k].last) Object.assign(m[k], { txt, last: x.date, kcal: e.kcal, p: e.protein_g });
  }
  return Object.values(m).sort((a, b) => b.n - a.n || b.last.localeCompare(a.last)).slice(0, 10);
}
// The coach's WhatsApp chat has no phone number and is missing from WhatsApp's share list, so no link can carry the text there.
// One tap copies the message and opens WhatsApp itself; you paste it in the coach's chat. Photos are attached there too.
const waOpen = () => { if (/iPhone|iPad|Android/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1) location.href = 'whatsapp://'; else window.open('https://web.whatsapp.com/', '_blank', 'noopener'); };
const waBtn = (k, label, ghost = true, ok = true) => `<button class="btn${ghost ? ' ghost' : ''}" data-wa="${esc(k)}"${ok ? '' : ' disabled'}>${label}</button>`;
async function copyTxt(txt) {
  try { await navigator.clipboard.writeText(txt); return true; } catch {}
  const a = document.createElement('textarea'); a.value = txt; a.readOnly = true; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); a.setSelectionRange(0, txt.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); return ok;
}
async function waClick(b) {
  const k = b.dataset.wa, sheet = tellOpen() === k, txt = tellMsg(k);
  if (!await copyTxt(txt)) { prompt('Copying was blocked. Copy this message yourself:', txt); }
  waOpen();
  toldNow(tellKey(k).replace(/^eat(?=:|$)/, 'food')); if (sheet && isFood(k)) tellSave(k, { ...tellState(k), sent: true });
  render(); const p = sheet && $('#ttold'); if (p) p.textContent = '✓ Copied. Paste it in the coach’s chat.';
}
function tellMsg(k) {
  const f = tellState(k);
  if (k.startsWith('s:')) return Coach.tellText('session', f, findSes(k.slice(2)));
  if (k.startsWith('move:')) { const s = findSes(k.slice(5)); return s ? Coach.tellText('move', { to: moveTo(s) }, s) : ''; }
  const nk = /^(food|eat|burn)(?::(.+))?$/.exec(k);
  if (nk) return Coach.tellText(nk[1], { ...f, date: nk[2], time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) });
  if (k.startsWith('week:')) { const dr = draftOf(+k.slice(5)); return dr ? Plan.draftText(dr, today()) : ''; }
  if (k.startsWith('off:')) { const n = +k.slice(4), O = offIn(n); return limited(n) ? Plan.reflowText(Plan.reflow(D, n, today(), O)) : 'Tap what you can’t do this week.'; }
  if (k === 'fix') return Coach.tellText('fix', { items: waiting().map(x => x.text) });
  if (k === 'rules') return Coach.tellText('rules', { items: Coach.rulesList(D, today()).flatMap(g => g.items.map(x => `${x.k}: ${x.v}`)) });
  if (k.startsWith('foods:')) { const d = k.slice(6); return Coach.tellText('foods', { date: d, items: mealsOf(D.daily.find(x => x.date === d)).filter(m => !foodsOf(m).length).map(m => `${m.name || 'Meal'}${m.time ? ` (${m.time})` : ''}${m.items ? `: ${m.items}` : ''}`) }); }
  return Coach.tellText(k, f);
}
const tellReady = k => { const f = tellState(k); return k === 'fix' || k === 'rules' || k.startsWith('move:') || (k.startsWith('week:') && !!draftOf(+k.slice(5))) || (k.startsWith('off:') && limited(+k.slice(4))) || /^(eat|burn)(:|$)/.test(k) || k.startsWith('foods:') || (isFood(k) ? arr(f.items).length > 0 || !!f.note?.trim() : k === 'race' ? !!f.race?.trim() : k === 'morning' ? !!(f.energy || f.sick || f.note?.trim()) : !!(f.done)); };
// Where the sessions of a day that is not free can go by our rules, and what is better left out.
function moveList(n) {
  const O = offIn(n); if (!limited(n)) return ''; const R = Plan.reflow(D, n, today(), O), day = d => fd(d, { weekday: 'short', day: 'numeric' });
  const row = (s, t) => `<div class="wkr"${ddA('s:' + sesId(s))}>${spIc(s.sport, 1)}<div><b>${esc(titleOf(s))}${star(s)}</b><small>${t}</small></div></div>`;
  return `<div class="mvl">${R.moves.map(m => row(m.s, `${esc(day(m.s.date))} → <b>${esc(day(m.to))}</b>`)).join('')}${R.drops.map(m => row(m.s, m.away ? `Left out, ${AWAY[m.away].toLowerCase()} this week` : Coach.isLong(m.s) ? 'Left out. It comes again next week' : 'Left out. Nothing to make up')).join('')}${R.moves.length || R.drops.length ? '' : '<p class="sub">Nothing has to move.</p>'}</div>`;
}
function ddTell(k) {
  const f = tellState(k), s = k.startsWith('s:') ? findSes(k.slice(2)) : null; if (k.startsWith('s:') && !s) return '<div class="empty">This session is no longer in the data.</div>';
  const q = (label, field, opts, multi) => `<div class="tq"><span id="tq_${field}">${label}</span><div class="opt${opts.length >= 10 && !multi ? ' ten' : ''}" role="group" aria-labelledby="tq_${field}">${opts.map(o => `<button data-tf="${field}" data-tv="${esc(o)}"${multi ? ' data-tm="1"' : ''} aria-pressed="${multi ? arr(f[field]).includes(String(o)) : String(f[field] ?? '') === String(o)}">${esc(o)}</button>`).join('')}</div></div>`;
  const pain = q('Any pain?', 'hurt', ['No', 'A little', 'Yes']) + (f.hurt && f.hurt !== 'No' ? q('Where?', 'pain', PAIN, true) : '');
  const note = (ph, l = 'Anything else?') => `<div class="tq"><label for="tnote">${l}</label><textarea id="tnote" data-tn="note" rows="2" placeholder="${esc(ph)}">${esc(f.note || '')}</textarea></div>`;
  let head, body;
  if (k === 'morning') { head = ddH('Morning check-in', 'Tells the coach what Garmin can’t see'); body = q('Energy', 'energy', [1, 2, 3, 4, 5]) + q('Feeling sick?', 'sick', ['No', 'A little', 'Yes']) + pain + note('For example: late night, big lunch planned'); }
  else if (s) {
    head = ddH('Tell the coach', `${icoTitle(s)} · ${esc(fd(s.date))}`);
    body = q('Did you do it?', 'done', ['All of it', 'Part of it', 'Skipped']) + (f.done === 'Skipped' ? q('Why?', 'why', ['No time', 'Tired', 'Sick', 'Pain', 'Weather', 'Travel'])
      : (f.done ? q('How hard was it? 1 = very easy, 10 = all out', 'rpe', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) + q('How did it feel?', 'feel', ['Great', 'Good', 'OK', 'Heavy', 'Bad']) : '')) + (f.done ? pain : '') + note(TELL_HINT[s.sport] || 'Anything the watch can’t see');
  } else if (k.startsWith('move:')) { const m = findSes(k.slice(5)), to = m && moveTo(m); head = ddH('Ask the coach to move it', m ? `${icoTitle(m)}${to ? ` · ${esc(fd(m.date, { weekday: 'short', day: 'numeric' }))} → ${esc(fd(to, { weekday: 'short', day: 'numeric' }))}` : ''}` : ''); body = ''; }
  else if (isFood(k)) {
    const M = knownMeals(); head = ddH(k === 'food' ? 'What did you eat?' : `What did you eat on ${esc(fd(k.slice(5)))}?`, 'Write it, or tap a meal you had before. Send photos in the coach’s chat');
    const meals = `<div class="tq"><span id="tq_food">Meals you log often</span><div class="fopt" role="group" aria-labelledby="tq_food">${M.map(m => `<button data-tf="items" data-tv="${esc(m.txt)}" data-tm="1" aria-pressed="${arr(f.items).includes(m.txt)}"><b>${esc(m.txt)}</b><small>${[isNum(m.kcal) ? `${kc(m.kcal)} kcal` : '', isNum(m.p) ? `${Math.round(m.p)} g protein` : ''].filter(Boolean).join(' · ')}</small></button>`).join('')}</div></div>`;
    body = note('For example: 3 eggs, 2 slices of bread, salad', 'Write what you ate') + (M.length ? meals : '');
  } else if (k === 'race') { head = ddH('Choose your race', 'The coach builds the plan back from this day'); body = `<div class="tq"><label for="trace">Race</label><input id="trace" data-tn="race" type="text" placeholder="For example: Ironman Barcelona" value="${esc(f.race || '')}"></div><div class="tq"><label for="tdate">Date</label><input id="tdate" data-tn="date" type="date" value="${esc(f.date || '')}"></div>`; }
  else if (k.startsWith('foods:')) { head = ddH('Ask for the breakdown', 'Values for each food, for all the meals of that day that don’t have them'); body = ''; }
  else if (k === 'rules') { head = ddH('Send the rules to the coach', 'The coach compares them with the rules it saved'); body = ''; }
  else if (k === 'fix') { head = ddH('Ask the coach to fix it', 'The app found these on its own'); body = ''; }
  else if (k.startsWith('week:')) { const n = +k.slice(5); head = ddH(`Week ${n} for the coach`, 'The coach checks your calendar and writes it'); body = `<div class="tq"><span>What you can’t do this week</span>${offRow(n)}</div>`; }
  else if (k.startsWith('off:')) { const n = +k.slice(4); head = ddH('What you can’t do this week', 'Tap a day that is not free, or the bike or pool that is missing'); body = offRow(n) + moveList(n); }
  else return '<div class="empty">Nothing to show.</div>';
  const ok = tellReady(k), told = toldAt(tellKey(k));
  return head + `<div class="tell">${body}<div class="tq"><span>Your message</span><pre class="tmsg" id="tmsg" tabindex="0">${esc(tellMsg(k))}</pre></div>
    <div class="acts">${waBtn(k, 'Copy and open WhatsApp', false, ok)}<button class="btn ghost" data-tcopy="${esc(k)}"${ok ? '' : ' disabled'}>Copy only</button></div>
    <p class="sub" id="ttold" role="status">${told ? `Copied at ${esc(told)}. Paste it in the coach’s chat.` : 'Then paste it in the coach’s chat.'}</p></div>`;
}
const tellOpen = () => { const k = DDS[DDS.length - 1]; return k?.startsWith('tell:') ? k.slice(5) : null; };
// The message and the buttons follow the typing, without redrawing the sheet (that would close the keyboard).
function tellLive(k) { const m = $('#tmsg'); if (m) m.textContent = tellMsg(k); document.querySelectorAll('#dd [data-tcopy],#dd [data-wa]').forEach(b => { b.disabled = !tellReady(k); }); }
document.addEventListener('input', e => { const n = e.target.dataset?.tn, k = tellOpen(); if (!n || !k) return; tellSave(k, { ...tellState(k), [n]: e.target.value }); tellLive(k); });
async function tellClick(b) {
  const k = tellOpen(); if (!k) return false;
  if (b.dataset.tf) {
    const f = { ...tellState(k) }, n = b.dataset.tf, v = b.dataset.tv;
    if (b.dataset.tm) f[n] = arr(f[n]).includes(v) ? arr(f[n]).filter(x => x !== v) : [...arr(f[n]), v];
    else f[n] = String(f[n]) === v ? null : n === 'rpe' || n === 'energy' ? +v : v;
    if (n === 'hurt' && f.hurt === 'No') f.pain = [];
    f.noPain = f.hurt === 'No'; f.painLevel = f.hurt === 'A little' ? 'a little' : f.hurt === 'Yes' ? 'clear pain' : '';
    tellSave(k, f); const s = k.startsWith('s:') && /^(done|why)$/.test(n) ? findSes(k.slice(2)) : null;
    // What you tell the coach about a session of today counts here at once.
    if (s?.date === today() && s.status === 'planned') { ownSet(k.slice(2), f.done === 'Skipped' ? 'rest' : f.done === 'All of it' ? 'plan' : f.done ? 'less' : '', f.why || ''); render(); } else ddDraw(true);
    [...document.querySelectorAll('#dd [data-tf]')].find(x => x.dataset.tf === n && x.dataset.tv === v)?.focus({ preventScroll: true });
    return true;
  }
  if (!b.dataset.tcopy) return false;
  const txt = tellMsg(k), said = t => { toldNow(tellKey(k)); if (isFood(k)) tellSave(k, { ...tellState(k), sent: true }); render(); const p = $('#ttold'); if (p) p.textContent = t; };
  try { await navigator.clipboard.writeText(txt); said('✓ Copied. Now paste it into the coach’s chat.'); }
  catch { const r = document.createRange(); r.selectNodeContents($('#tmsg')); const g = getSelection(); g.removeAllRanges(); g.addRange(r); $('#ttold').textContent = 'Copying was blocked here. The text is selected: press Copy.'; }
  return true;
}

// ---------- screens and routing ----------
const ROUTES = { food: scrFood, today: scrToday, week: scrWeek, plan: scrPlan, trends: scrTrends, history: scrHistory, tests: scrTests, rules: scrRules, log: scrLog, reads: scrReads };
function route() { const h = location.hash.slice(1); return ROUTES[h] ? h : 'today'; }
// Where the keyboard focus was, so a redraw doesn't lose it.
function focusKey() {
  const a = document.activeElement, root = $('#app'); if (!a || !root?.contains?.(a)) return null;
  if (a.id) return { q: '#' + a.id, s: a.selectionStart, e: a.selectionEnd };
  if (a.getAttribute('aria-label')) return { q: `${a.tagName.toLowerCase()}[aria-label="${CSS.escape(a.getAttribute('aria-label'))}"]` };
  const k = ['data-dd', 'data-own', 'data-off', 'data-wk', 'data-goweek', 'data-pk', 'data-prg', 'data-fsp', 'data-range', 'data-hsp'].find(x => a.hasAttribute(x)); return k ? { q: `[${k}="${CSS.escape(a.getAttribute(k))}"]` } : null;
}
const WIDE = ['today', 'week', 'trends', 'history'], UNDER = { tests: 'plan', rules: 'plan', log: 'plan', history: 'trends', reads: 'today' }; // two columns on a wide screen; which tab a sub-page belongs to
function render() {
  if (!D) return; drawn = Date.now();
  document.body.classList.remove('login');
  ROs.forEach(r => r.disconnect()); ROs.length = 0; charts.length = 0;
  header();
  const r = route(), nr = UNDER[r] || r, root = $('#app'), fk = focusKey(), imp = { v: $('#imp')?.value, t: $('#impMsg')?.textContent, c: $('#impMsg')?.className };
  document.querySelectorAll('nav.tabs a').forEach(a => a.getAttribute('href') === '#' + nr ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  root.classList.toggle('fresh', isFresh); isFresh = false; root.classList.toggle('wide', WIDE.includes(r)); $('.top .in')?.classList.toggle('wide', WIDE.includes(r));
  let html;
  try { html = ROUTES[r](); } catch (e) { console.error(e); html = `<div class="empty">This screen could not be drawn from the current data.<br><span class="sub">${esc(e.message)}</span></div>`; }
  root.innerHTML = (NOTE ? `<div class="banner">${esc(NOTE)}</div>` : '') + html;
  if (r === 'log') { if ($('#imp') && imp.v) $('#imp').value = imp.v; if ($('#impMsg') && imp.t) { $('#impMsg').textContent = imp.t; $('#impMsg').className = imp.c; } }
  if (fk) { const x = root.querySelector(fk.q); if (x) { x.focus({ preventScroll: true }); if (isNum(fk.s) && x.setSelectionRange) try { x.setSelectionRange(fk.s, fk.e); } catch {} } }
  mount(charts, ROs, root);
  ensureWx();
  if (DDS.length) ddDraw(true); // new data: refresh the open detail in place
  goNow();
}
// Opens a week, or a day of food, on its own screen. From inside a sheet the sheet closes first, so Back does not run into it.
const fromSheet = go => { if (!DDS.length) return go(); window.addEventListener('popstate', go, { once: true }); ddClose(); };
const goWeek = n => fromSheet(() => { if (route() === 'week') { weekSel = n; render(); window.scrollTo(0, 0); } else { pendingWeek = n; location.hash = 'week'; } });
const goFood = d => fromSheet(() => { if (route() === 'food') { nutPick(d); window.scrollTo(0, 0); } else { pendingDay = d; location.hash = 'food'; } });
let pendingWeek = null, pendingDay = null, swDir = 0, isFresh = true; // isFresh: the next draw is the first of a screen, so its rings and bars may fill
// Going back returns to the same place on the page. A new page starts at its top.
const PAGES = {}; let pageId = 0, pageN = 0;
try { window.history.scrollRestoration = 'manual'; pageId = pageN = window.history.state?.pg || 0; window.history.replaceState({ pg: pageId }, ''); } catch {}
window.addEventListener('hashchange', () => {
  PAGES[pageId] = { y: window.scrollY, week: weekSel, day: nutSel }; const pg = window.history.state?.pg, old = pg != null ? PAGES[pg] : null;
  pageId = pg ?? ++pageN; if (pg == null) try { window.history.replaceState({ ...window.history.state, pg: pageId }, ''); } catch {}
  weekSel = old ? old.week : pendingWeek; pendingWeek = null; nutSel = old ? old.day : pendingDay; nutSelOn = today(); pendingDay = null; logAll = false; Object.assign(HS, { m: null, q: '', sp: '', n: 30 }); isFresh = !old; render(); window.scrollTo(0, old?.y || 0); swIn();
});
// Swipe left or right on a screen for the next or previous tab, in the order of the tab bar. The page follows the finger,
// slides out on release and the next one slides in from the other side; a short or slow drag springs back.
// Not on charts (a finger there reads the values), form fields or rows that scroll sideways, not while a detail sheet
// is open, and not from the screen edges.
const TABS = ['today', 'week', 'trends', 'food', 'plan'], SWM = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
let swS = null, swBusy = false;
const sideScroll = el => { for (let e = el; e && e !== document.body; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true; return false; };
function swNext(dx) { const r = route(), i = TABS.indexOf(UNDER[r] || r), j = i + (dx < 0 ? 1 : -1); return i < 0 || j < 0 || j >= TABS.length ? null : TABS[j]; }
function swipeTab(dx) { const t = swNext(dx); if (!t) return false; swDir = dx < 0 ? 1 : -1; location.hash = '#' + t; return true; }
const swSet = (x, o, tr) => { const r = $('#app'); if (!r?.style) return; r.style.transition = tr ?? 'none'; r.style.transform = x ? `translate3d(${x}px,0,0)` : ''; r.style.opacity = o == null ? '' : o; };
const swDone = () => { swSet(0, null, ''); swBusy = false; };
// After the new screen is drawn: it comes in from the side the finger moved away from.
function swIn() {
  const d = swDir; swDir = 0; const r = $('#app');
  if (!d || !r?.style || !SWM()) return swBusy && swDone();
  swSet(d * innerWidth * 0.5, 0); void r.offsetWidth;
  swSet(0, 1, 'transform .3s cubic-bezier(.2,.8,.2,1), opacity .22s ease-out'); setTimeout(swDone, 320);
}
document.addEventListener('touchstart', e => {
  const t = e.touches[0], x = e.target;
  swS = D && !swBusy && e.touches.length === 1 && !DDS.length && $('#app')?.contains(x) && t.clientX > 24 && t.clientX < innerWidth - 24
    && !x.closest('.fig,input,textarea,select,[data-noswipe]') && !sideScroll(x) ? { x: t.clientX, y: t.clientY, t: Date.now(), lock: null } : null;
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!swS) return; const t = e.touches[0], dx = t.clientX - swS.x, dy = t.clientY - swS.y;
  if (!swS.lock) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; swS.lock = Math.abs(dx) > Math.abs(dy) * 1.2 && !String(window.getSelection?.() || '') ? 'x' : 'y'; }
  if (swS.lock !== 'x') { swS = null; return; }
  if (e.cancelable) e.preventDefault();
  if (!SWM()) return;
  const can = !!swNext(dx); swSet(can ? dx : dx * 0.25, can ? 1 - Math.min(0.4, Math.abs(dx) / innerWidth * 0.6) : 1);
}, { passive: false });
document.addEventListener('touchcancel', () => { if (swS?.lock === 'x') swSet(0, null, 'transform .2s ease-out, opacity .2s'); swS = null; });
document.addEventListener('touchend', e => {
  const s = swS; swS = null; if (!s || s.lock !== 'x') return;
  const dx = e.changedTouches[0].clientX - s.x, v = Math.abs(dx) / Math.max(1, Date.now() - s.t), to = swNext(dx);
  if (!to || !(Math.abs(dx) > innerWidth * 0.25 || (Math.abs(dx) > 40 && v > 0.4))) { swSet(0, null, 'transform .25s cubic-bezier(.2,.8,.2,1), opacity .25s'); return; }
  if (!SWM()) return swipeTab(dx);
  swBusy = true; const d = dx < 0 ? 1 : -1;
  swSet(-d * innerWidth, 0, 'transform .17s ease-in, opacity .17s ease-in');
  setTimeout(() => { swipeTab(dx); setTimeout(() => swBusy && swDone(), 900); }, 170);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && DDS.length) return ddClose();
  const dd = e.target.closest?.('[data-dd]');
  if (dd && (e.key === 'Enter' || e.key === ' ') && e.target === dd) { e.preventDefault(); ddOpen(dd.dataset.dd); }
});
document.addEventListener('click', async e => {
  if (e.target.id === 'dd') return ddClose();
  // A tap on the chart itself shows its popup; only the button in the popup opens something.
  if (e.target.closest('.fig') && !e.target.closest('.fig [data-dd],.fig button')) return;
  if (e.target.closest('[data-ddclose]')) return ddClose();
  if (e.target.closest('[data-ddback]')) return ddBack();
  const wa = e.target.closest('[data-wa]'); if (wa) return waClick(wa);
  const dd = e.target.closest('[data-dd]'), bt = e.target.closest('button');
  if (dd && !(bt && bt !== dd && dd.contains(bt))) return ddOpen(dd.dataset.dd);
  const nd = e.target.closest('[data-nday]'); if (nd) return goFood(nd.dataset.nday);
  const t = bt, hr = !t && e.target.closest('[data-href]'); if (hr && !e.target.closest('a,summary,details')) { location.hash = hr.dataset.href; return; }
  if (!t) return;
  if (t.dataset.tf || t.dataset.tcopy) return tellClick(t);
  if (t.dataset.ddgo) return ddGo(t.dataset.ddgo);
  if (t.dataset.off) { offSet(t.dataset.off); render(); return; }
  if (t.dataset.away) { const [n, k] = t.dataset.away.split(':'); awaySet(+n, k); render(); return; }
  if (t.dataset.ph) return phoneTap(t.dataset.ph);
  if (t.dataset.own) { const v = t.dataset.own, i = v.indexOf(':'), at = t.closest('#dd') ? '#dd' : '#app'; ownPick(v.slice(i + 1), v.slice(0, i)); render(); document.querySelector(`${at} [data-own="${CSS.escape(v)}"]`)?.focus({ preventScroll: true }); return; }
  if (t.dataset.rdone) { const id = t.dataset.rdone; readSet(id, !readLog().read[id]); render(); }
  else if (t.dataset.hm) { HS.m = t.dataset.hm; render(); }
  else if (t.dataset.hsp != null) { HS.sp = t.dataset.hsp; HS.n = 30; render(); }
  else if (t.dataset.hclear != null) { HS.sp = HS.q = ''; HS.n = 30; render(); }
  else if ('hmore' in t.dataset) { HS.n += 30; $('#hlist').innerHTML = safe('list', histList); }
  else if (t.dataset.go) fromSheet(() => { location.hash = t.dataset.go; });
  else if ('logall' in t.dataset) { logAll = true; render(); }
  else if (t.dataset.nmove) { const ds = nutView(), k = nutCur(ds) + +t.dataset.nmove; if (ds[k]) nutPick(ds[k].date); }
  else if (t.dataset.wk) { weekSel = +t.dataset.wk; render(); }
  else if (t.dataset.pk) { planKey = t.dataset.pk; render(); }
  else if (t.dataset.prg) { progTab = t.dataset.prg; render(); }
  else if (t.dataset.fsp) { fitSp = t.dataset.fsp; render(); }
  else if (t.dataset.goweek) goWeek(+t.dataset.goweek);
  else if (t.dataset.range) { range = t.dataset.range; render(); }
  else if (t.id === 'impGo' || t.id === 'impCheck') {
    const m = $('#impMsg'); m.className = 'msg'; let obj;
    try { obj = JSON.parse($('#imp').value); } catch (err) { m.className = 'msg err'; m.textContent = 'Not valid JSON: ' + err.message; return; }
    const { E, W } = validate(obj);
    if (E.length) { m.className = 'msg err'; m.textContent = 'Not saved. Fix these:\n• ' + E.join('\n• '); return; }
    const warn = W.length ? '\nWarnings:\n• ' + W.join('\n• ') : '';
    if (t.id === 'impCheck') { m.className = 'msg ok'; m.textContent = `Valid: ${arr(obj.sessions).length} sessions, ${arr(obj.daily).length} days.` + warn; return; }
    t.disabled = true; m.textContent = 'Saving…';
    try { await save(obj); m.className = 'msg ok'; m.textContent = 'Saved.' + warn; }
    catch (err) { m.className = 'msg err'; m.textContent = 'Save failed: ' + (err?.message || err?.code || err) + (err?.code === 'invalid_argument' ? '\nOnly the owner can write coach data.' : ''); }
    t.disabled = false;
  }
  else if (t.id === 'cpy') {
    // Full export (all history), used to seed the Google Sheet. If the clipboard is blocked, show it to select by hand.
    // What the coach wrote goes out as it came, not what the app worked out on top of it.
    const txt = (SRC === 'api' || SRC === 'cache') && localStorage.getItem(CK) || JSON.stringify(D), n = `${D.sessions.length} sessions, ${D.daily.length} days`;
    try { await navigator.clipboard.writeText(txt); $('#cpyMsg').textContent = `Copied: ${n}.`; }
    catch { $('#cpyMsg').innerHTML = `Copy was blocked here. Select all the text below and copy it (${esc(n)}):<textarea id="cpyTxt" readonly spellcheck="false" style="min-height:120px;margin-top:8px"></textarea>`; const a = $('#cpyTxt'); a.value = txt; a.focus(); a.select(); }
  }
});

// ---------- standalone site: data from the Google Sheet (Apps Script) behind a read password ----------
const PWK = 'im_pw', CK = 'im_cache', CKT = 'im_cache_at', FURL = window.IRONMAN_FEED || '', FK = 'im_feed';
try { FEED = FURL && JSON.parse(localStorage.getItem(FK)) || null; } catch {}
// Garmin's numbers come from their own address. The page never waits for them: they are laid over what is on screen when they arrive.
// now: the script asks Garmin at this moment, and does not wait for its next round.
let feeding = null;
const feedLoad = now => (feeding = Promise.resolve(feeding).then(() => feedLoad1(now)));
async function feedLoad1(now) {
  if (!FURL || !localStorage.getItem(PWK)) return;
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 25000); if (now) asked = Date.now(); // a stalled answer must not hold up the next one
  try {
    const j = await askScript(FURL, { action: 'feed', since: FEED?.at || '', ...(now ? { now: true } : {}) }, ac.signal); if (!j.ok) return;
    const sig = f => JSON.stringify([f?.days, f?.acts, f?.problem, f?.broken]), next = Feed.join(FEED, j), news = sig(next) !== sig(FEED);
    FEED = next; try { localStorage.setItem(FK, JSON.stringify(FEED)); } catch {}
    if (news && ['api', 'cache'].includes(SRC)) redraw(true);
  } catch {} finally { clearTimeout(to); }
}
const forget = () => { for (const k of [PWK, CK, CKT, FK]) localStorage.removeItem(k); FEED = RAW = null; phoneGone(); };
let lastLoad = 0, loading = false, inflight = null;
const sinceTxt = t => { const s = Math.round((Date.now() - t) / 1000); return s < 45 ? 'just now' : s < 3600 ? `${Math.round(s / 60)} min ago` : new Date(t).toLocaleString('en-GB', { ...(ymd(new Date(t)) === today() ? {} : { weekday: 'short' }), hour: '2-digit', minute: '2-digit' }); };
// Refresh button on the Today screen: pulls the latest from the Sheet and says when it last did.
function refreshBtn() {
  const c = localStorage.getItem(CKT), at = lastLoad || (c ? Date.parse(c) : 0);
  return `<button class="rfb${loading ? ' on' : ''}" id="todayRefresh" aria-label="${loading ? 'Refreshing' : at ? `Updated ${esc(sinceTxt(at))}. Refresh` : 'Refresh'}"${loading ? ' disabled' : ''}><span class="ic">↻</span><span class="tx">${loading ? 'Refreshing…' : at ? 'Updated ' + esc(sinceTxt(at)) : 'Refresh'}</span></button>`;
}
// One refresh for button and pull alike. If one is already running (for example the automatic one when the app opens),
// wait for that one instead of ignoring the request. Says how it went.
async function userRefresh(show) {
  const before = lastLoad;
  show('Refreshing…', true);
  await apiLoad();
  const ok = lastLoad !== before;
  if (ok && FURL) { show('Asking Garmin…', true); await Promise.race([feeding, new Promise(r => setTimeout(r, 15000))]); }
  show(ok ? 'Updated ✓' : 'No connection, try again', false, ok);
  return ok;
}
async function todayRefresh() {
  const set = (txt, spin, ok) => { const b = $('#todayRefresh'); if (!b) return; b.classList.toggle('on', spin); b.classList.toggle('ok', !!ok); b.disabled = spin; b.querySelector('.tx').textContent = txt; };
  const ok = await userRefresh(set);
  setTimeout(() => { const b = $('#todayRefresh'); if (b && !loading) { b.classList.remove('ok'); b.querySelector('.tx').textContent = ok ? 'Updated just now' : 'Refresh'; } }, 2500);
}
function showLogin(msg) {
  SRC = 'login'; NOTE = '';
  $('#tWeek').textContent = ''; $('#tCd').textContent = '';
  document.body.classList.add('login');
  $('#app').innerHTML = `<div class="lgh"><img src="icons/icon-180.png?v=3" alt=""><h1>Road to Ironman</h1><p>Sign in to open your dashboard.</p></div><form id="login" class="card" autocomplete="on">
    <label class="k" for="pw">Password</label>
    <input id="pw" name="password" type="password" autocomplete="current-password" required style="width:100%;margin:8px 0 12px;min-height:46px;border-radius:12px;border:1px solid var(--line);background:var(--panel2);color:var(--ink);padding:0 12px;font-size:16px">
    <button class="btn" type="submit" style="width:100%">Open dashboard</button>
    <div class="msg err" role="status">${esc(msg || '')}</div></form>
    <p class="sub lgf">The password stays on this phone. Your training data is never stored in this site's code.</p>`;
  $('#pw').focus();
}
function apiLoad(quiet) {
  if (inflight) { if (!quiet) inflight.loud = true; return inflight; }
  const p = apiLoad1(quiet).finally(() => { inflight = null; });
  inflight = p; return p;
}
// The copy on this phone, as it came.
const saved = () => { try { return JSON.parse(localStorage.getItem(CK)); } catch { return null; } };
// Data that arrived: kept on the phone, and drawn when something in it changed.
function show(data, quiet) {
  const old = localStorage.getItem(CK), G = Coach.guard(data, saved(), today()), raw = JSON.stringify(G.data), news = raw !== old || String(LOST) !== String(G.lost), same = SRC === 'api' && !news;
  // What is on the screen was worked out today from the very same copy: no need to do it again.
  const fresh = news || normed !== today() || !['api', 'cache'].includes(SRC), wait = typing() && ['api', 'cache'].includes(SRC);
  LOST = G.lost; RAW = raw; if (fresh && !wait) { D = G.data; norm(); } SRC = 'api'; NOTE = '';
  try { localStorage.setItem(CK, raw); localStorage.setItem(CKT, new Date().toISOString()); } catch {}
  loading = false; if (wait) { if (!same) redraw(fresh); } else if (!same || !quiet || inflight?.loud) render();
}
// One question to a script. An answer that is no data (sheet: true) means something in the Sheet is broken, not the connection.
async function askScript(url, body, signal) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...body, password: localStorage.getItem(PWK) }), signal });
  let j; try { j = await r.json(); } catch { throw Object.assign(new Error('no valid answer'), { sheet: true }); }
  if (!j.ok && j.error !== 'unauthorized') throw Object.assign(new Error(j.details?.[0] || j.error || 'no valid answer'), { sheet: !['busy', 'try_later'].includes(j.error) });
  return j;
}
// The script that reads Garmin can read the Sheet too, and leaves out only the rows that are broken. Used when the first one gives up.
async function spareLoad(quiet) {
  if (!FURL) return false;
  try { const j = await askScript(FURL, { action: 'read' }); if (!j.ok || !j.data) return false; lastLoad = Date.now(); show(j.data, quiet); return true; } catch { return false; }
}
async function apiLoad1(quiet) {
  if (!localStorage.getItem(PWK)) return showLogin();
  loading = true;
  // Give up after 25 s so a stalled connection never blocks later refreshes.
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null, to = ac && setTimeout(() => ac.abort(), 25000), ask = () => askScript(API, { action: 'read' }, ac?.signal);
  try {
    let j; try { j = await ask(); } catch (e) { if (!e.sheet) throw e; await new Promise(r => setTimeout(r, 2500)); j = await ask(); } // Google sometimes fails once and is fine a moment later
    if (!j.ok) { forget(); return showLogin('Wrong password.'); }
    if (!j.data && !saved()) return useSample('Connected, but the Sheet has no data yet. Import it there (Ironman → Import JSON…). Showing sample data.');
    if (!j.data) throw Object.assign(new Error('the meta tab is empty'), { sheet: true });
    lastLoad = Date.now(); UPD = j.updates || []; LOADERR = '';
    show(j.data, quiet);
    feedLoad(); feedLoad(true); // first what is ready, then what Garmin has at this moment
  } catch (e) {
    loading = false;
    const was = LOADERR, c = saved(); LOADERR = e.sheet ? e.message : '';
    if (LOADERR && await spareLoad(quiet)) return feedLoad();
    if (c && (SRC !== 'api' || LOADERR !== was)) {
      D = c; norm(); SRC = SRC === 'api' && !LOADERR ? 'api' : 'cache';
      NOTE = `${LOADERR ? 'The Sheet can’t be read right now.' : 'Can’t reach the data right now.'} Showing the copy saved ${new Date(localStorage.getItem(CKT)).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}.`; render();
      if (LOADERR) feedLoad(); // it knows which row is broken
    }
    else if (!c) { SRC = 'error'; $('#app').innerHTML = `<div class="empty">Can't load the data.<br><span class="sub">${esc(e.message || e)}</span><br><br><button class="btn ghost" id="reload">Try again</button></div>`; }
  } finally { loading = false; if (to) clearTimeout(to); }
}
// ---------- notifications ----------
// The Garmin script wakes the phone, and sw.js writes the words. Here they are turned on, and the worker is told what it can't know by itself: your password and your marks.
const PHK = 'im_phone', PHONE = 'phone-notes', phoneOn = () => { const p = keep.get(PHK); return p?.to ? p : null; }; // { to: the phone's address, kinds, since }
const phoneCan = () => window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const phoneBox = async (k, v) => { const c = await caches.open(PHONE), u = `./phone/${k}`; if (v !== undefined) return v === null ? c.delete(u) : c.put(u, new Response(JSON.stringify(v))); try { return await (await c.match(u)).json(); } catch { return null; } };
let PH = { busy: '', msg: '', err: false, key: null, old: false }, phoneTold = '', tested = null;
function phoneNote() {
  const p = phoneOn(); if (!p) return; const me = { pw: localStorage.getItem(PWK), kinds: p.kinds, since: p.since, answers: { day: today(), set: answers() }, off: offMarks(), away: awayMarks(), test: tested }, s = JSON.stringify(me);
  if (s === phoneTold) return; phoneTold = s; return phoneBox('me', me).catch(() => { phoneTold = ''; });
}
function phoneGone() { const on = phoneOn(); keep.set(PHK, null); phoneTold = ''; if (!on) return; caches.delete(PHONE).catch(() => {}); navigator.serviceWorker?.ready.then(r => r.pushManager.getSubscription()).then(s => s?.unsubscribe()).catch(() => {}); }
const phoneSite = () => location.origin + location.pathname.replace(/[^/]*$/, '');
async function phoneJoin(kinds) {
  const key = PH.key || (await askScript(FURL, { action: 'phone' })).key, m = (await navigator.serviceWorker.ready).pushManager; await (await m.getSubscription())?.unsubscribe(); // an old one may belong to another key
  const { endpoint: to } = await m.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) });
  await askScript(FURL, { action: 'phone', on: to, kinds, site: phoneSite() }); keep.set(PHK, { to, kinds, since: Date.now() - 6e4 }); await phoneNote();
}
const phoneTest = async () => { tested = Date.now(); await phoneNote(); await askScript(FURL, { action: 'phone', test: phoneOn().to }); };
const PH_SAY = { unknown_action: 'The Garmin script on Google still runs its older version. Paste the new one first, then come back here.', not_sent: 'The phone’s address did not answer. Turn notifications off and on again.' };
async function phoneTap(do_) {
  if (PH.busy) return; const [k, v] = do_.split(':'), on = phoneOn(), say = (msg, err) => { PH = { ...PH, busy: '', msg, err: !!err }; ddDraw(true); };
  PH = { ...PH, busy: do_, msg: '', err: false };
  try {
    if (k === 'on') {
      const ok = Notification.requestPermission(); ddDraw(true); // first of all, while the tap still counts
      if (await ok !== 'granted') return say('', true);
      await phoneJoin(Object.keys(Notes.KINDS)); await phoneTest(); render(); return say('It is on. A test is on its way, give it up to half a minute.');
    }
    ddDraw(true);
    if (k === 'test') { await phoneTest(); return say('Sent. It comes within half a minute.'); }
    if (k === 'off') { await askScript(FURL, { action: 'phone', off: on.to }).catch(() => {}); phoneGone(); render(); return say('Notifications are off on this phone.'); }
    if (k === 'k') { const kinds = Object.keys(Notes.KINDS).filter(x => x === v ? !on.kinds.includes(x) : on.kinds.includes(x)); await askScript(FURL, { action: 'phone', on: on.to, kinds, site: phoneSite() }); keep.set(PHK, { ...on, kinds }); await phoneNote(); return say(''); }
  } catch (e) { say(PH_SAY[e?.message] || 'That did not work. Check the connection and try again.', true); }
}
// Before the button is there it is known whether the script can do it at all.
async function phoneAsk() { if (PH.key || Date.now() - (PH.asked || 0) < 2e4) return; PH.asked = Date.now(); try { PH.key = (await askScript(FURL, { action: 'phone' })).key || null; PH.old = false; } catch (e) { PH.old = e?.message === 'unknown_action'; } if (DDS[DDS.length - 1] === 'phone') ddDraw(true); }
function ddPhone() {
  const on = phoneOn(), head = ddH('Notifications', 'Up to four on a usual day, and only when there is something to say.'), note = (t, c = '') => `<p class="phn ${c}">${t}</p>`, K = Object.entries(Notes.KINDS);
  if (!phoneCan()) return head + note(/iPhone|iPad/.test(navigator.userAgent) ? 'Open the app from its icon on the Home Screen. On an iPhone, notifications work only there.' : 'This browser can’t get notifications.');
  if (!on && !PH.key) phoneAsk();
  const blocked = Notification.permission === 'denied', msg = PH.msg ? note(esc(PH.msg), PH.err ? 'bad' : 'good') : '';
  const list = K.map(([k, [l, d]]) => { const t = `<span><b>${l}</b><small>${d}</small></span>`, y = on?.kinds.includes(k); return on ? `<button class="phk" role="switch" aria-checked="${y}" data-ph="k:${k}"${PH.busy ? ' disabled' : ''}>${t}<i aria-hidden="true"></i></button>` : `<div class="phk">${t}</div>`; }).join('');
  return `${head}<div class="lgrp phl">${list}</div>
    ${blocked ? note('They are blocked for this app. To allow them: iPhone Settings, Notifications, Ironman.', 'bad') : on ? `<div class="acts"><button class="btn ghost" data-ph="test"${PH.busy ? ' disabled' : ''}>${PH.busy === 'test' ? 'Sending…' : 'Send a test'}</button><button class="btn ghost" data-ph="off"${PH.busy ? ' disabled' : ''}>Turn off</button></div>` : PH.old ? note(PH_SAY.unknown_action, 'bad') : `<div class="acts"><button class="btn" data-ph="on"${PH.busy ? ' disabled' : ''}>${PH.busy ? 'Turning on…' : 'Turn on'}</button></div>`}
    ${msg}${note('What is sent to the phone is an empty wake-up call. The words are written on the phone itself.', 'sm')}`;
}
// The phone may have dropped its address, or got a new one. As long as it is allowed, it signs up again by itself.
async function phoneCheck() {
  const p = phoneOn(); if (!p || !phoneCan()) return;
  try { if (Notification.permission !== 'granted') { askScript(FURL, { action: 'phone', off: p.to }).catch(() => {}); return phoneGone(); } const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s?.endpoint !== p.to) await phoneJoin(p.kinds); } catch {}
}
// A tap on a notification: the worker leaves a word where it leads. A workout can come in a moment after the app opened, so it is looked for again at every redraw, for half a minute.
let going = null;
async function goRead() { try { const g = await phoneBox('go'); if (!g) return; await phoneBox('go', null); if (Date.now() - g.at < 12e4) { going = { to: String(g.open), until: Date.now() + 3e4 }; goNow(); } } catch {} }
function goNow() {
  if (!going || !D) return; const { to, until } = going; if (Date.now() > until) { going = null; return; }
  if (!to.startsWith('s:')) { going = null; fromSheet(() => { location.hash = `#${to}`; }); return; }
  if (!findSes(to.slice(2))) return; going = null; if (DDS[DDS.length - 1] !== to) ddOpen(to);
}
if (API && FURL) {
  navigator.serviceWorker?.addEventListener('message', e => { if (e.data === 'go') goRead(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && phoneOn()) goRead(); });
  if (phoneOn()) { goRead(); setTimeout(phoneCheck, 4000); }
}

if (API) {
  document.addEventListener('submit', e => { if (e.target.id !== 'login') return; e.preventDefault(); const v = $('#pw').value; if (!v) return; localStorage.setItem(PWK, v); $('#app').innerHTML = '<p class="sub">Loading training data…</p>'; apiLoad(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'reload') apiLoad();
    else if (b.id === 'lostOk') { localStorage.removeItem(CK); LOST = []; apiLoad(); }
    else if (b.id === 'todayRefresh') todayRefresh();
    else if (b.id === 'logout') { if (phoneOn()) askScript(FURL, { action: 'phone', off: phoneOn().to }).catch(() => {}); forget(); D = null; showLogin(); }
  });
  // Pull down from the top of any screen to refresh (not while a detail sheet is open).
  const PULL = 60; let py = null, pd0 = 0, busy = false;
  const ptr = document.createElement('div'); ptr.id = 'ptr'; ptr.setAttribute('aria-hidden', 'true'); ptr.innerHTML = '<span class="ic">↻</span><span class="tx"></span>'; document.body.appendChild(ptr);
  const ptrShow = (d, txt, spin, ok) => { ptr.style.transform = `translate(-50%,${Math.min(d, PULL + 20) - 50}px)`; ptr.style.opacity = Math.min(1, d / PULL); ptr.querySelector('.ic').style.transform = spin ? '' : `rotate(${d * 4}deg)`; ptr.classList.toggle('on', !!spin); ptr.classList.toggle('ok', !!ok); ptr.querySelector('.tx').textContent = txt; };
  const ptrHide = () => { ptr.style.transition = 'transform .25s, opacity .25s'; ptr.style.transform = 'translate(-50%,-60px)'; ptr.style.opacity = 0; ptr.classList.remove('on', 'ok'); setTimeout(() => ptr.style.transition = '', 260); };
  const atTop = () => (window.scrollY || document.documentElement.scrollTop || 0) <= 2;
  document.addEventListener('touchstart', e => { py = (!busy && atTop() && $('#dd').hidden && localStorage.getItem(PWK) && e.touches.length === 1) ? e.touches[0].clientY : null; pd0 = 0; }, { passive: true });
  document.addEventListener('touchmove', e => { if (py == null) return; if (swS?.lock === 'x') { pd0 = 0; return ptrHide(); } pd0 = (e.touches[0].clientY - py) * 0.5; if (pd0 <= 0 || !atTop()) { pd0 = 0; return ptrHide(); } ptrShow(pd0, pd0 >= PULL ? 'Release to refresh' : 'Pull to refresh'); }, { passive: true });
  document.addEventListener('touchcancel', () => { if (py != null) { py = null; ptrHide(); } });
  document.addEventListener('touchend', async () => {
    if (py == null) return; py = null;
    if (pd0 < PULL) return ptrHide();
    busy = true;
    const ok = await userRefresh((txt, spin, good) => ptrShow(PULL, txt, spin, good));
    setTimeout(() => { ptrHide(); busy = false; }, ok ? 900 : 1800);
  });
  // New coach data shows up when the app comes back to the front, and every 10 minutes while open.
  document.addEventListener('visibilitychange', () => { if (document.hidden || !localStorage.getItem(PWK)) return; (Date.now() - lastLoad > 60000 ? apiLoad(true) : Promise.resolve()).finally(syncWait); });
  setInterval(() => { if (!document.hidden && localStorage.getItem(PWK)) apiLoad(true); }, 300000);
}

// ---------- app updates ----------
// GitHub lets phones keep old files for 10 minutes. On open and when coming back to the front,
// check version.txt; if a newer version is out, refetch the page past the cache and reload once.
const APP_V = '202701021923';
async function checkUpdate() {
  if (!/^https?:/.test(location.protocol)) return;
  try {
    const r = await fetch('version.txt?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    const v = (await r.text()).trim();
    if (!v || v === APP_V || sessionStorage.getItem('im_upd') === v || typing() || DDS.length) return;
    sessionStorage.setItem('im_upd', v);
    await Promise.all(['./', 'index.html'].map(u => fetch(u, { cache: 'reload' }).catch(() => {})));
    location.reload();
  } catch {}
}
checkUpdate();
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
// The offline copy (sw.js): the app opens at once, and also without a connection. On for the live site. IRONMAN_SW = false in config.js turns it off and clears what it saved.
if (typeof navigator !== 'undefined' && navigator.serviceWorker && window.isSecureContext) {
  if (window.IRONMAN_SW ?? !!API) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  else if (window.IRONMAN_SW === false) navigator.serviceWorker.getRegistrations().then(L => L.forEach(r => r.unregister())).then(() => caches.keys()).then(K => K.filter(k => k.startsWith('im-')).forEach(k => caches.delete(k))).catch(() => {});
}

// ---------- load ----------
(async () => {
  if (API) { const c = saved(); if (c && localStorage.getItem(PWK)) { try { D = c; norm(); SRC = 'cache'; render(); } catch {} } apiLoad(true).finally(() => { window.splashOff?.(); syncWait(); }); return; }
  window.splashOff?.();
  const timer = setTimeout(() => { if (SRC === 'loading') useSample('Could not reach the data store yet. Showing sample data.'); }, 10000);
  let db = null;
  try { db = typeof claude !== 'undefined' && claude.use ? await claude.use('db') : null; } catch { db = null; }
  if (!db) { clearTimeout(timer); useSample('Sample data: the data store is not available in this view.'); return; }
  DB = db;
  let gotMeta = false;
  const sync = () => {
    if (META) { clearTimeout(timer); SRC = 'db'; NOTE = ''; assemble(); render(); }
    else if (gotMeta) { clearTimeout(timer); useSample('Sample data: the coach has not sent any data yet.'); }
  };
  const fail = () => { if (!META) { gotMeta = true; sync(); } };
  db.doc('coach/meta').onSnapshot(s => { META = s.exists ? s.data() : null; if (!s.metadata.fromCache) gotMeta = true; sync(); }, fail);
  db.collection('sessions').onSnapshot(q => { SES = {}; q.docs.forEach(d => SES[d.id] = d.data()?.items || []); if (META) sync(); }, () => {});
  db.collection('daily').onSnapshot(q => { DAY = {}; q.docs.forEach(d => DAY[d.id] = d.data()?.items || []); if (META) sync(); }, () => {});
  db.collection('history').orderBy('saved_at', 'desc').limit(60).onSnapshot(q => { HIST = q.docs.map(d => ({ id: d.id, ...d.data() })); if (route() === 'log' && D) render(); }, () => {});
})();
}
