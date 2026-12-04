import Image from "next/image";

import userIcon from "@/public/images/user-icon.png";

export function Testimonial() {
  return (
    <section className="bg-surface px-6 py-16 text-center md:py-20">
      <p className="text-sm font-medium tracking-widest text-accent uppercase">Success Stories</p>
      <blockquote className="mx-auto mt-5 max-w-4xl text-2xl leading-9 font-medium text-text-darker md:text-3xl md:leading-11">
        &ldquo;I used to spend my evenings copy-pasting resumes. Now I open my dashboard to see
        interviews waiting. It feels like cheating. Had 3 offers on the table simultaneously.&rdquo;
      </blockquote>
      <figure className="mt-6 flex items-center justify-center gap-3">
        <Image src={userIcon} alt="" className="size-12 rounded-lg" />
        <figcaption className="text-left">
          <p className="text-base font-semibold text-text-black">Tom Wilson</p>
          <p className="text-sm text-text-secondary">Junior Developer</p>
        </figcaption>
      </figure>
    </section>
  );
}
