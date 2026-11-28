export function MadeleineShell({ filled }: { filled: boolean }) {
  return (
    <svg className="shell" data-filled={filled} viewBox="0 0 20 16" aria-hidden="true">
      <path className="shell-body" d="M10 15C6.6 15 3.2 13.1 1.8 9.8.7 7.1 1.6 3.6 4.4 2.2c3.2-1.5 8-1.5 11.2 0 2.8 1.4 3.7 4.9 2.6 7.6C16.8 13.1 13.4 15 10 15Z" />
      <path className="shell-ridges" d="M10 13.6 3.4 5M10 13.6 6.4 2.6M10 13.6V2M10 13.6l3.6-11M10 13.6 16.6 5" />
    </svg>
  );
}
