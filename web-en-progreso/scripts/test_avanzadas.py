import importlib.util, json, subprocess, sys, tempfile, unittest
from pathlib import Path

_spec = importlib.util.spec_from_file_location("avanzadas", Path(__file__).with_name("avanzadas.py"))
av = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(av)

IDS = [1, 2]


def ev(kind, team=None):
    return {"accion_tipo": kind, "equipo_id": IDS[team] if team is not None else 0}


class Posesiones(unittest.TestCase):
    def test_tras_perdida_y_segunda_oportunidad(self):
        e = [ev("INICIO-PERIODO"), ev("TIRO2-FALLADO", 0), ev("REBOTE-DEFENSIVO", 1),
             ev("PERDIDA", 1), ev("RECUPERACION", 0), ev("CANASTA-2P", 0),     # 0: 2 tras pérdida
             ev("TIRO3-FALLADO", 1), ev("REBOTE-OFENSIVO", 1), ev("CANASTA-3P", 1),  # 1: 3 de segunda oportunidad
             ev("TIRO2-FALLADO", 0), ev("REBOTE-DEFENSIVO", 1), ev("CANASTA-2P", 1)]  # nada
        r = av.attribute_possessions(e, IDS)
        self.assertEqual(r, {"pxp": [2, 0], "sop": [0, 3]})

    def test_tiros_libres_y_tecnicas(self):
        e = [ev("INICIO-PERIODO"), ev("PERDIDA", 1), ev("CANASTA-2P", 0), ev("CANASTA-1P", 0),  # y-1 cuenta
             ev("TECNICA-C1", 1), ev("CANASTA-1P", 0),  # técnica: no se atribuye
             ev("TIRO2-FALLADO", 1), ev("REBOTE-OFENSIVO", 1), ev("CANASTA-1P", 1)]
        r = av.attribute_possessions(e, IDS)
        self.assertEqual(r, {"pxp": [3, 0], "sop": [0, 1]})

    def test_estado_ambiguo_no_atribuye(self):
        e = [ev("INICIO-PERIODO"), ev("REBOTE-OFENSIVO", 0), ev("CANASTA-2P", 0), ev("PERDIDA", 0), ev("FINAL-PERIODO"), ev("CANASTA-2P", 1)]
        self.assertEqual(av.attribute_possessions(e, IDS), {"pxp": [0, 0], "sop": [0, 0]})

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

    def test_posesiones(self):
        tot = {"pxp": 0, "sop": 0, "pts": 0}
        for t in self.d["equipos"]:
            for k in ("pxp", "sop"):
                self.assertTrue(0 <= t[k]["pf"] <= t["pts"] and 0 <= t[k]["pc"] <= t["opp"], (k, t["equipo"]))
                tot[k] += t[k]["pf"]
            tot["pts"] += t["pts"]
            self.assertEqual(len(t["forma5"]), min(5, t["pj"]))
        self.assertTrue(12 <= 100 * tot["pxp"] / tot["pts"] <= 28, tot)
        self.assertTrue(6 <= 100 * tot["sop"] / tot["pts"] <= 16, tot)
        for g in self.d["partidos"].values():
            for c in g["claves"]:
                self.assertTrue(c["pxp"]["pf"] >= 0 and c["sop"]["pf"] >= 0)

    def test_jornadas(self):
        self.assertTrue(self.d["jornadas"])
        for j in self.d["jornadas"]:
            self.assertTrue(j["jugador"] and j["equipo"] and j["jugador"]["val"] is not None, j)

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
