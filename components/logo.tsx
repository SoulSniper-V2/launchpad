// The Launchpad mark: a box afloat. The box is the machine (instabox), the
// two bars under it are the hull lines of boat's sail mark.
export function Mark({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={className}>
      <path d="M12 1.5 21 6.25 12 11 3 6.25Z" fill="currentColor" fillOpacity={0.42} />
      <path d="M3 6.25 12 11v7.25L3 13.5Z" fill="currentColor" fillOpacity={0.72} />
      <path d="M12 11 21 6.25v7.25L12 18.25Z" fill="currentColor" />
      <path d="M0 20h24v2H0zM3 23h18v1H3z" fill="currentColor" shapeRendering="crispEdges" />
    </svg>
  );
}

export function Logo() {
  return (
    <a href="/" className="group flex items-center gap-2.5 font-medium tracking-[-0.01em] text-foreground">
      <span className="grid size-7 place-items-center overflow-hidden rounded-[7px] bg-primary text-primary-foreground">
        {/* The box bobs when you touch it. */}
        <span className="block origin-bottom group-hover:animate-[bob_700ms_cubic-bezier(.33,0,.2,1)] motion-reduce:group-hover:animate-none">
          <Mark size={17} />
        </span>
      </span>
      <span className="text-[15px]">Launchpad</span>
    </a>
  );
}
