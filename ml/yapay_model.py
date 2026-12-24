"""Ölçüm sayfası için: gerçek bir modelin iskeletini korur, ağırlıklarını sabit sayıyla değiştirir.
Dosya birkaç yüz KB olur ama cihaz gerçek model kadar çalışır ve bellek harcar. Hiçbir şey tanımaz.
Kullanım: python ml/yapay_model.py gercek.onnx web/olcum/yapay28m.onnx"""

import sys

import numpy as np
import onnx
from onnx import helper, numpy_helper

m = onnx.load(sys.argv[1])
g = m.graph
kalan, dugum = [], []
for t in g.initializer:
    if t.data_type == onnx.TensorProto.FLOAT and np.prod(t.dims) > 512:
        kalan.append(numpy_helper.from_array(np.array(t.dims, "int64"), t.name + "_boy"))
        dugum.append(
            helper.make_node("ConstantOfShape", [t.name + "_boy"], [t.name], value=helper.make_tensor("v", 1, [1], [0.01]))
        )
    else:
        kalan.append(t)
eski = list(g.node)
del g.initializer[:], g.node[:]
g.initializer.extend(kalan)
g.node.extend(dugum + eski)
onnx.checker.check_model(m)
onnx.save(m, sys.argv[2])
