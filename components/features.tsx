const DIVE_FEATURES = [
  {
    title: "Монголоор хэлээд удирд",
    body: "Кирилл болон латинаар бичих, эсвэл «Рэйни» гэж дуудаад шууд тушаал өгнө.",
  },
  {
    title: "Зөвхөн таны хоолойг танина",
    body: "Гурван богино бичлэгээр хоолойн профайл үүсгэж, DPAPI-аар зөвхөн таны компьютерт шифрлэж хадгална.",
  },
  {
    title: "Интернэтгүй орчинд ч хурдан",
    body: "Дотоод whisper.cpp хөдөлгүүрээр яриаг газар дээр нь танина — өгөгдөл гадагш гарахгүй.",
  },
  {
    title: "Эрсдэлийг танаас заавал асууна",
    body: "Файл устгах, илгээх зэрэг чухал үйлдэл дээр шар зөвшөөрлийн карт гаргаж таны баталгааг авна.",
  },
];

const LENS_FEATURES = [
  {
    title: "Эх программыг өөрчлөхгүй",
    body: "Word, Excel, Photoshop зэрэг дурын Windows программын цэс, товч дээр монгол орчуулга зөөлөн давхарлана.",
  },
  {
    title: "Auto · Hover · Region горим",
    body: "Бүхэл цонхоор нь, хулгана заасан товчоор нь, эсвэл сонгосон хэсгээрээ орчуулж харна.",
  },
  {
    title: "Нэг товчоор эх текст рүү шилж",
    body: "Ctrl+Alt+O дарж байх хооронд орчуулга түр нуугдаж анхны англи цэс тэр чигтээ харагдана.",
  },
  {
    title: "Нууцлал бүрэн хамгаалагдсан",
    body: "Нууц үгийн талбарыг автоматаар алгасна. Windows 10 болон 11 дээр оффлайн ажиллана.",
  },
];

export function Features() {
  return (
    <section className="editorial-band relative z-10">
      <div className="editorial-split">
        <article className="copy-plate h-full">
          <p className="hero-index">01 — RAINYDIVE</p>
          <h2 className="display editorial-title">Дуу хоолойгоор удирдах агент</h2>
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
        <article className="copy-plate h-full">
          <p className="hero-index">02 — RAINY LENS</p>
          <h2 className="display editorial-title">Программын цэс орчуулагч</h2>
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
