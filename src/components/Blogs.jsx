import { BLOGS_DATA } from "../data/siteData";
import { SectionKicker } from "./SectionKicker";
import { NextButton } from "./NextButton";

function BlogThumbArtwork({ kind }) {
  if (kind === "mint") {
    return (
      <div className="absolute inset-0 bg-mint">
        <div className="absolute left-1/2 top-1/2 h-[100px] w-[100px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[rgba(10,10,10,0.85)]" />
        <div className="absolute left-1/2 top-1/2 h-[44px] w-[44px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF5A1F]" />
      </div>
    );
  }
  if (kind === "amber") {
    return (
      <div className="absolute inset-0 bg-amber">
        <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d="M30 150 L80 90 L120 120 L170 50" stroke="#0A0A0A" strokeWidth="10" fill="none" strokeLinecap="round" />
        </svg>
      </div>
    );
  }
  return (
    <div className="absolute inset-0 bg-ocean">
      <div className="absolute left-[40px] top-[60px] h-[90px] w-[120px] rounded-[10px] bg-[rgba(10,10,10,0.85)]" />
      <div className="absolute left-[60px] top-[80px] h-2 w-[70px] rounded bg-[#00C48C]" />
    </div>
  );
}

export function Blogs() {
  const { featured, posts } = BLOGS_DATA;

  return (
    <section id="blogs" className="theme-transition relative overflow-hidden border-t border-line py-20 lg:py-[110px]">
      <div className="relative z-[1] mx-auto max-w-[1200px] px-6 lg:px-10">
        <div className="flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-end">
          <div>
            <SectionKicker number={BLOGS_DATA.number}>{BLOGS_DATA.kicker}</SectionKicker>
            <h2 className="font-display text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[56px] lg:text-[64px]">
              {BLOGS_DATA.title} <span className="bg-sunset bg-clip-text text-transparent">{BLOGS_DATA.titleAccent}</span>
            </h2>
          </div>
          <p className="max-w-[340px] text-base leading-[1.6] text-muted">{BLOGS_DATA.intro}</p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-7 lg:grid-cols-[1.35fr_1fr]">
          <article className="relative flex min-h-[460px] flex-col justify-end overflow-hidden rounded-3xl p-7 text-white md:min-h-[560px] md:p-10">
            <div className="absolute inset-0">
              <svg viewBox="0 0 700 700" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
                <defs>
                  <linearGradient id="featuredGradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#7A3CFF" />
                    <stop offset=".5" stopColor="#FF2E7E" />
                    <stop offset="1" stopColor="#FF5A1F" />
                  </linearGradient>
                </defs>
                <rect width="700" height="700" fill="url(#featuredGradient)" />
                <circle cx="520" cy="180" r="150" fill="#FFB020" opacity=".7" />
                <circle cx="180" cy="260" r="200" fill="#ffffff" opacity=".12" />
                <path d="M0 520 Q200 420 380 500 T700 470 L700 700 L0 700Z" fill="#0A0A0A" opacity=".5" />
              </svg>
            </div>
            <div className="absolute inset-0 z-[1] bg-[linear-gradient(180deg,rgba(10,10,10,0)_30%,rgba(10,10,10,0.92)_100%)]" />
            <div className="relative z-[2]">
              <span className="inline-block rounded-full bg-sunset px-3 py-[7px] text-xs font-semibold uppercase tracking-[0.1em]">
                {featured.category}
              </span>
              <h3 className="mt-[18px] max-w-[620px] font-display text-[32px] font-semibold leading-[1.05] tracking-[-0.02em] md:text-[48px]">
                {featured.title}
              </h3>
              <p className="mt-4 max-w-[540px] text-base leading-[1.55] text-[#e7e7e2]">{featured.excerpt}</p>
              <div className="mt-[22px] flex flex-wrap items-center gap-3.5 text-[13px] font-medium text-[#cfcfca]">
                {featured.meta.map((entry, idx) => (
                  <span key={idx} className="flex items-center gap-3.5">
                    {idx > 0 && <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[#cfcfca]" />}
                    {entry}
                  </span>
                ))}
              </div>
            </div>
          </article>

          <div className="grid gap-5 lg:grid-rows-3">
            {posts.map((post) => (
              <a
                key={post.title + post.category}
                href="#blogs"
                className="grid grid-cols-[120px_1fr] items-center gap-5 rounded-[18px] border border-line bg-paper p-3.5 text-ink no-underline transition-[transform,box-shadow] duration-300 ease-in-out hover:-translate-y-1 hover:shadow-[0_16px_32px_rgba(0,0,0,0.1)] sm:grid-cols-[150px_1fr]"
              >
                <div className="relative h-full min-h-[120px] overflow-hidden rounded-xl">
                  <BlogThumbArtwork kind={post.thumb} />
                </div>
                <div>
                  <div className={`text-[11px] font-semibold uppercase tracking-[0.1em] ${post.categoryColor}`}>{post.category}</div>
                  <h3 className="mt-2 font-display text-xl font-semibold leading-[1.25]">{post.title}</h3>
                  <div className="mt-2.5 text-xs font-medium text-muted">
                    {post.meta}
                    {post.pending && (
                      <span className="ml-1.5 inline-block rounded bg-accent px-1.5 py-[3px] text-[10px] font-semibold uppercase tracking-[0.08em] text-paper">
                        Title pending
                      </span>
                    )}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>

        <div className="mt-[72px]">
          <NextButton href={BLOGS_DATA.buttonLink}>{BLOGS_DATA.buttonText}</NextButton>
        </div>
      </div>
    </section>
  );
}
