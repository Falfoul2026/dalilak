"""Trial only: quality of free, on-runner machine translation (MADLAD-400 3B). No secrets, no database."""
import time

import ctranslate2
import sentencepiece as spm
from huggingface_hub import snapshot_download

REPO = "Nextcloud-AI/madlad400-3b-mt-ct2-int8"
REV = "aa32bbdeba7880eff2096ec044cb155a340a9400"
SAMPLES = [
    "مطعم للبيع",
    "خصم 20% على كل المشاوي",
    "وجبة شاورما مع بطاطا وكولا بـ 10 يورو بس",
    "كل يوم أحد فطور شامي مفتوح، الأطفال ببلاش",
    "منوصل على كل بروكسل، التوصيل مجاني فوق 30 يورو",
    "مطلوب معلم شاورما بخبرة سنتين، دوام كامل",
    "أهلا فيكم بمطعمنا، أكل بيتي وجو عائلي",
    "برونو بيحب الكنافة هون، لازم تجربوها!",
]
path = snapshot_download(REPO, revision=REV)
sp = spm.SentencePieceProcessor(model_file=f"{path}/spiece.model")
tr = ctranslate2.Translator(path, device="cpu", compute_type="int8", inter_threads=1, intra_threads=4)
for s in SAMPLES:
    print("\nAR", s)
    for lang in ("en", "fr", "nl", "de", "es", "it"):
        t = time.time()
        r = tr.translate_batch([sp.encode(f"<2{lang}> {s}", out_type=str)], beam_size=4, no_repeat_ngram_size=4, max_decoding_length=200)
        print(f"  {lang} ({time.time() - t:.1f}s)", sp.decode(r[0].hypotheses[0]), flush=True)
