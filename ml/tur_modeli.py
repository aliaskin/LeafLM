import yollar as Y
import onnx
from onnx import helper

m = onnx.load(str(Y.CIKTI / "spq.onnx"))
g = m.graph
prod = {o: n for n in g.node for o in n.output}


def up(t, op):
    while prod[t].op_type != op:
        t = prod[t].input[0]
    return prod[t]


q = prod[g.output[0].name]
sm = up(q.input[0], "Softmax")
rs = up(sm.input[0], "Reshape")
print(q.op_type, sm.output, rs.output, rs.input)
del g.output[:]
g.node.append(helper.make_node("Identity", [sm.output[0]], ["prob"]))
g.node.append(helper.make_node("Cast", [rs.output[0]], ["emb"], to=1))
g.output.extend(
    [helper.make_tensor_value_info("prob", 1, [1, 2102]), helper.make_tensor_value_info("emb", 1, [1, 1280])]
)
# drop now-unused nodes
used = {"prob", "emb"}
keep = []
for n in reversed(g.node):
    if any(o in used for o in n.output):
        keep.append(n)
        used |= set(n.input)
del g.node[:]
g.node.extend(reversed(keep))
g.input[0].name = "image"
for n in g.node:
    for k, i in enumerate(n.input):
        if i == "map/TensorArrayStack/TensorArrayGatherV3":
            n.input[k] = "image"
del g.value_info[:]
onnx.checker.check_model(m)
onnx.save(m, str(Y.CIKTI / "species.onnx"))
