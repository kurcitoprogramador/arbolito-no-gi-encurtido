"""Ejecuta notebooks/como-funciona.ipynb de arriba abajo con la biblioteca estándar, sin instalar Jupyter.

    python scripts/probar-notebook.py             falla si una celda falla o si su salida guardada quedó vieja
    python scripts/probar-notebook.py --guardar   además, actualiza las salidas guardadas
"""
import ast
import contextlib
import io
import json
import os
import sys
import types
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
RUTA = Path(__file__).resolve().parents[1] / "notebooks" / "como-funciona.ipynb"


class HTML:
    mime = "text/html"

    def __init__(self, data):
        self.data = data


class SVG(HTML):
    mime = "image/svg+xml"


display = types.ModuleType("IPython.display")
display.HTML, display.SVG = HTML, SVG
sys.modules["IPython"], sys.modules["IPython.display"] = types.ModuleType("IPython"), display


def ejecutar(codigo, entorno):
    """Corre una celda y devuelve lo que imprimió y el valor de su última expresión, como hace Jupyter."""
    arbol, valor, salida = ast.parse(codigo), None, io.StringIO()
    ultima = ast.Expression(arbol.body.pop().value) if arbol.body and isinstance(arbol.body[-1], ast.Expr) else None
    with contextlib.redirect_stdout(salida):
        exec(compile(arbol, "celda", "exec"), entorno)
        if ultima:
            valor = eval(compile(ultima, "celda", "eval"), entorno)
    return salida.getvalue(), valor


def salidas(texto, valor, n):
    s = [{"name": "stdout", "output_type": "stream", "text": texto.splitlines(True)}] if texto else []
    if valor is not None:
        plano = f"<IPython.core.display.{type(valor).__name__} object>" if isinstance(valor, HTML) else repr(valor)
        datos = {valor.mime: valor.data.splitlines(True)} if isinstance(valor, HTML) else {}
        s.append({"data": {**datos, "text/plain": [plano]}, "execution_count": n, "metadata": {}, "output_type": "execute_result"})
    return s


def visible(lista):
    """Lo que se ve de una salida, sin detalles de formato."""
    return ["".join(o.get("text") or next((v for k, v in o["data"].items() if k != "text/plain"), o["data"]["text/plain"])) for o in lista]


def main():
    cuaderno = json.loads(RUTA.read_text(encoding="utf-8"))
    entorno, viejas, n = {"__name__": "__main__"}, [], 0
    os.chdir(RUTA.parent)
    for i, celda in enumerate(cuaderno["cells"]):
        if celda["cell_type"] != "code":
            continue
        n += 1
        try:
            nuevas = salidas(*ejecutar("".join(celda["source"]), entorno), n)
        except Exception as e:
            sys.exit(f"La celda {i} falló: {type(e).__name__}: {e}")
        if visible(nuevas) != visible(celda["outputs"]):
            viejas.append(i)
        celda["outputs"], celda["execution_count"] = nuevas, n
    print(f"{n} celdas ejecutadas sin errores")
    if "--guardar" in sys.argv:
        RUTA.write_text(json.dumps(cuaderno, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
        print("Salidas guardadas. Cambiaron las celdas:", viejas or "ninguna")
    elif viejas:
        sys.exit(f"Salidas guardadas desactualizadas en las celdas {viejas}. Actualiza con: python scripts/probar-notebook.py --guardar")
    else:
        print("Las salidas guardadas coinciden con los datos")


if __name__ == "__main__":
    main()
