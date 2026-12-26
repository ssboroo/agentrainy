import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { RainyLogo } from "@/components/logo";
import { RainCanvas } from "@/components/webgl/rain-canvas";
import { SmoothScroll } from "@/components/smooth-scroll";

export const metadata: Metadata = {
  title: "Лицензийн мэдэгдэл",
  description: "RAINY LENS Apache-2.0 лицензийн мэдэгдэл.",
};

export default function LicenseNoticesPage() {
  return (
    <>
      <SmoothScroll />
      <RainCanvas />
      <div className="site-canvas min-h-screen">
        <header className="site-wrap relative z-10 flex items-center justify-between pt-6 text-[#0B1220]">
          <Link href="/" aria-label="RAINY нүүр">
            <RainyLogo />
          </Link>
          <Link href="/" className="btn-ghost">
            Нүүр хуудас
          </Link>
        </header>
        <main className="site-wrap relative z-10 py-20 lg:py-28">
          <article className="license-sheet">
            <p className="hero-index">RAINY LENS v1.0.0</p>
            <h1 className="display mt-4 text-3xl font-bold sm:text-4xl">Лицензийн мэдэгдэл</h1>
            <p className="mt-4 text-base text-ink-soft">
              RAINY LENS нь Apache License 2.0-оор түгээгдэнэ. RAINYDIVE нь RAINY
              STUDIO-ийн арилжааны лицензтэй бүтээгдэхүүн.
            </p>

            <section className="mt-8 space-y-3 text-sm leading-7">
              <h2 className="text-xl font-semibold">Apache License 2.0</h2>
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
              <h2 className="text-xl font-semibold">Холбоо барих</h2>
              <p>
                RAINY STUDIO · business@rainy.studio · 90220101 · Telegram:{" "}
                <a
                  className="font-semibold text-rainy-deep underline"
                  href="https://t.me/boroobro"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  @boroobro
                </a>
              </p>
            </section>
          </article>
        </main>
        <Footer />
      </div>
    </>
  );
}
