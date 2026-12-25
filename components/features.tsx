const DIVE_FEATURES = [
  {
    title: "Кирилл ба латин тушаал",
    body: "Монгол хэлээр дуу болон текстээр удирдана. Сэрээх үг: «Рэйни».",
  },
  {
    title: "Миний хоолой",
    body: "3 дээжтэй дууны профайл. DPAPI шифрлэлттэй, төхөөрөмж дээрээ үлдэнэ.",
  },
  {
    title: "Офлайн танилт",
    body: "whisper.cpp яриа таних. Сүлжээгүй ажиллана.",
  },
  {
    title: "Таван үе шаттай агент",
    body: "Ажиглах → Төлөвлөх → Эрсдэл → Гүйцэтгэх → Баталгаажуулах.",
  },
];

const LENS_FEATURES = [
  {
    title: "UI давхарга орчуулга",
    body: "Англи цэс, товч, харилцах цонх дээр монгол шошго тавина. Эх програмыг өөрчлөхгүй.",
  },
  {
    title: "Auto · Hover · Region",
    body: "Идэвхтэй цонх, заасан удирдлага, эсвэл чирж сонгосон хүрээ.",
  },
  {
    title: "Ctrl+Alt+O",
    body: "Дарж байх хугацаанд Auto давхарга нуугдаж эх англи текст харагдана.",
  },
  {
    title: "Нууцлал",
    body: "Нууц үгийн талбарыг алгасна. Windows 10/11 дээр офлайн ажиллана.",
  },
];

export function Features() {
  return (
    <section className="editorial-band relative z-10">
      <div className="editorial-split">
        <article className="copy-plate">
          <p className="hero-index">02 — RAINYDIVE</p>
          <h2 className="display editorial-title">Офлайн дуут агент</h2>
          <div className="editorial-list">
            {DIVE_FEATURES.map((item, index) => (
              <div key={item.title} className="editorial-row">
                <span>{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </article>
        <article className="copy-plate">
          <p className="hero-index">03 — RAINY LENS</p>
          <h2 className="display editorial-title">UI орчуулагч</h2>
          <div className="editorial-list">
            {LENS_FEATURES.map((item, index) => (
              <div key={item.title} className="editorial-row">
                <span>{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
