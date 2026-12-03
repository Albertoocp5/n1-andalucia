import json, subprocess, sys, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class Avanzadas(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        out = Path(cls.tmp.name) / "out.json"
        subprocess.run([sys.executable, "scripts/avanzadas.py", "../datos-fab-vivo", str(out)], cwd=ROOT, check=True, capture_output=True)
        cls.d = json.loads(out.read_text())

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_equipos(self):
        for t in self.d["equipos"]:
            c = t["cuartos"]
            self.assertEqual(sum(x["pf"] for x in c), t["pts"], t["equipo"])
            self.assertEqual(sum(x["pc"] for x in c), t["opp"], t["equipo"])
            self.assertLessEqual(t["banquillo"]["pts"], t["pts"])
            self.assertLessEqual(t["banquillo"]["min"], 200 * t["pj"])

    def test_origen_y_parciales(self):
        for t in self.d["equipos"]:
            self.assertAlmostEqual(sum(t["origen"].values()), 100, delta=0.3, msg=t["equipo"])
            pa = t["parciales"]
            self.assertTrue(all(v >= 0 for v in pa.values()), t["equipo"])
            self.assertLessEqual(pa["remontadas"], t["v"], t["equipo"])

    def test_jugadores(self):
        pf = {}
        for p in self.d["jugadores"]:
            self.assertTrue(0 <= p["dd"] <= p["pj"], p["nombre"])
            self.assertEqual(p["casa"]["pj"] + p["fuera"]["pj"], p["pj"])
            self.assertGreaterEqual(p["pf"], 0)
            self.assertGreaterEqual(p["fr"], 0)
            self.assertEqual(p["vic"]["pj"] + p["der"]["pj"], p["pj"], p["nombre"])
            self.assertTrue(p["astTov"] is None or p["astTov"] >= 0)
            pf[p["equipo"]] = pf.get(p["equipo"], 0) + p["pf"]
        self.assertEqual(set(pf), {t["equipo"] for t in self.d["equipos"]})


if __name__ == "__main__":
    unittest.main()
