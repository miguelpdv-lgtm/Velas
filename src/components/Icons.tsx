import Image from "next/image";

const icons = {
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="7.6" />
      <path d="m16.1 16.1 5.3 5.3" />
    </>
  ),
  bag: (
    <>
      <path d="M4 7.5h16l1 14H3l1-14Z" />
      <path d="M8 9V6a4 4 0 0 1 8 0v3" />
    </>
  ),
  menu: <path d="M2 8h20M2 16h20" />,
  close: <path d="m5 5 14 14M19 5 5 19" />,
  down: <path d="m5 9 7 7 7-7" />,
  plus: <path d="M4 12h16M12 4v16" />,
  minus: <path d="M4 12h16" />,
  right: <path d="M2 12h20m-7-7 7 7-7 7" />,
  left: <path d="M22 12H2m7-7-7 7 7 7" />,
};

export function Icon({ name, size = 22 }: { name: keyof typeof icons; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {icons[name]}
    </svg>
  );
}

export function Mark({ slug, size = 23 }: { slug: string; size?: number }) {
  return <Image alt="" width={size} height={size} src={`/signature/${slug}.svg`} />;
}

export function Logo() {
  return (
    <Image
      priority
      src="/signature/luminni.svg"
      width={208}
      height={25}
      alt="LUMINNI"
      className="logo"
    />
  );
}
