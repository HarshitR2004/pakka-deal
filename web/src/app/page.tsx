import { Toran } from "@/components/art/Toran";
import { Bazaar } from "@/components/start/Bazaar";
import { MicCheck } from "@/components/start/MicCheck";
import { Wordmark } from "@/components/ui/Wordmark";

export default function StartPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Toran />
      <header className="mx-auto w-full max-w-6xl px-6 pt-4 pb-10 text-center">
        <Wordmark />
        <h1 className="mt-6 font-sign text-[2.6rem] leading-[1.05] sm:text-6xl lg:text-7xl">
          <span className="block">Say your price.</span> <span className="block">Then stay quiet.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-xl text-pretty">
          Practise bargaining out loud with Indian sellers, and learn when silence wins you a better price.
        </p>
      </header>
      <main>
        <Bazaar />
      </main>
      <footer className="flex-1 bg-mor px-6 py-8 text-malai">
        <div className="mx-auto grid max-w-6xl items-start gap-x-12 gap-y-5 md:grid-cols-2">
          <MicCheck />
          <p className="max-w-prose">
            During a round, your voice is sent to Sarvam to be turned into text. The recording for your replay stays in
            this tab and is gone when you close it.
          </p>
        </div>
      </footer>
    </div>
  );
}
