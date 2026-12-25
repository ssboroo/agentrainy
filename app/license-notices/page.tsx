import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { RainyLogo } from "@/components/logo";
import { RainCanvas } from "@/components/webgl/rain-canvas";

export const metadata: Metadata = {
  title: "Лицензийн мэдэгдэл",
  description: "RAINY LENS Apache-2.0 лицензийн мэдэгдэл.",
};

export default function LicenseNoticesPage() {
  return (
    <div className="site-canvas min-h-screen">
      <RainCanvas />
      <header className="relative z-10 mx-auto flex max-w-4xl items-center justify-between px-4 pt-6 sm:px-6">
        <Link href="/" aria-label="RAINY нүүр">
          <RainyLogo />
        </Link>
        <Link href="/" className="btn-ghost px-4 py-2 text-sm">
          Нүүр хуудас
        </Link>
      </header>
      <main className="relative z-10 mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <article className="license-sheet">
          <p className="hero-index">RAINY LENS v1.0.0</p>
          <h1 className="display mt-4 text-5xl">Лицензийн мэдэгдэл</h1>
          <p className="mt-4 text-ink-soft">
            RAINY LENS нь Apache License 2.0-оор түгээгдэнэ. RAINYDIVE нь RAINY
            STUDIO-ийн арилжааны лицензтэй бүтээгдэхүүн.
          </p>

          <section className="mt-8 space-y-3 text-sm leading-7">
            <h2 className="text-xl font-extrabold">Apache License 2.0</h2>
            <p>
              Copyright 2026 RAINY STUDIO. Licensed under the Apache License,
              Version 2.0 (the &quot;License&quot;); you may not use this file
              except in compliance with the License. You may obtain a copy of
              the License at{" "}
              <a
                className="font-semibold text-rainy-deep underline"
                href="https://www.apache.org/licenses/LICENSE-2.0"
              >
                https://www.apache.org/licenses/LICENSE-2.0
              </a>
              .
            </p>
            <p>
              Unless required by applicable law or agreed to in writing,
              software distributed under the License is distributed on an
              &quot;AS IS&quot; BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
              KIND, either express or implied. See the License for the specific
              language governing permissions and limitations under the License.
            </p>
          </section>

          <section className="mt-8 space-y-3 text-sm leading-7">
            <h2 className="text-xl font-extrabold">RAINY LENS бүрэлдэхүүн</h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>Windows UI Automation — системийн API, програмыг өөрчлөхгүй.</li>
              <li>Windows OCR — төхөөрөмж дээрх текст танилт.</li>
              <li>SQLite толь — локал орчуулгын сан.</li>
              <li>
                Сонголттой локал AI багц (~175 MB) — офлайн туслах орчуулга.
              </li>
              <li>
                Click-through overlay, Ctrl+Alt+O эх текст харах, нууц үгийн
                талбар алгасах.
              </li>
            </ul>
          </section>

          <section className="mt-8 space-y-3 text-sm leading-7">
            <h2 className="text-xl font-extrabold">Холбоо барих</h2>
            <p>RAINY STUDIO · business@rainy.studio · 90220101 · agent.rainy.studio</p>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
}
