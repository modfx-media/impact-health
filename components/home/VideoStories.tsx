import { Reveal } from "@/components/motion/Reveal";
import { SectionHeading } from "@/components/home/SectionHeading";
import { VideoStoryPlayer } from "@/components/home/VideoStoryPlayer";

const BLOB = "https://e3uqoluifua23xeu.public.blob.vercel-storage.com";

const stories = [
  {
    src: `${BLOB}/F%20R%201.mp4`,
    poster: "/images/patient-stories/story-1-10s.jpg",
    label: "patient video story 1",
  },
  {
    src: `${BLOB}/F%20R%202.mp4`,
    poster: "/images/patient-stories/story-2-4s.jpg",
    label: "patient video story 2",
  },
];

export function VideoStories() {
  return (
    <section className="relative overflow-hidden bg-brand-navy py-14 sm:py-20">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_0%,rgba(64,144,185,0.28),transparent_70%)]" />
      <div className="relative mx-auto max-w-3xl px-6">
        <Reveal>
          <SectionHeading title="Real People. Real Stories" variant="dark" className="text-balance" />
          <p className="mx-auto mt-4 max-w-xl text-center text-base leading-relaxed text-white/80">
            Watch our patient testimonials and explore Google reviews to discover
            what makes our care different.
          </p>
        </Reveal>

        <div className="mx-auto mt-10 grid max-w-xs gap-6 md:max-w-none md:grid-cols-2">
          {stories.map((story, i) => (
            <Reveal key={story.src} delay={i * 0.12}>
              <VideoStoryPlayer {...story} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
