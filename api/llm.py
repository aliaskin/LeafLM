"""Dil modelinin takılacağı yer. Seçilen model buraya bağlanır, başka dosya değişmez."""


def hazir() -> bool:
    return False


def acikla(bitki: str, durum: str | None, guven: float, soru: str) -> str:
    """Kurallar: yalnız data/hastaliklar.json içindeki kaynaklı bilgiye dayan,
    güven düşükse söyle, emin olmadığın bitki için asla "yenir" deme."""
    raise NotImplementedError
