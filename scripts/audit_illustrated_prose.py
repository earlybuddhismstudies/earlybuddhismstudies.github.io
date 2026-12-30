#!/usr/bin/env python3
"""Inventory all tracked HTML and classify image/caption layouts without altering prose."""
import collections
import html.parser
import json
import pathlib
import subprocess
import sys

VOID = set("area base br col embed hr img input link meta param source track wbr".split())
class Node:
    def __init__(self, tag, attrs=(), parent=None):
        self.tag, self.attrs, self.parent, self.children, self.text = tag, dict(attrs), parent, [], []
    def walk(self):
        for c in self.children:
            yield c
            yield from c.walk()
    def classes(self):
        return set(self.attrs.get("class","").split())
    def has(self, tag):
        return any(c.tag==tag for c in self.walk())
    def ancestors(self):
        p=self.parent
        while p:
            yield p
            p=p.parent
    def label(self):
        return self.tag+("."+".".join(sorted(self.classes())) if self.classes() else "")
class Parser(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root=Node("root"); self.stack=[self.root]
    def handle_starttag(self,tag,attrs):
        # HTML permits omitted </p> before a block or subsequent paragraph.
        if self.stack[-1].tag=="p" and tag in {"p","div","section","figure","h1","h2","h3","h4","ul","ol","table","blockquote"}:
            self.stack.pop()
        n=Node(tag,attrs,self.stack[-1]);self.stack[-1].children.append(n)
        if tag not in VOID: self.stack.append(n)
    def handle_startendtag(self,tag,attrs):
        self.handle_starttag(tag,attrs)
        if tag not in VOID: self.handle_endtag(tag)
    def handle_endtag(self,tag):
        for idx in range(len(self.stack)-1,0,-1):
            if self.stack[idx].tag==tag:
                del self.stack[idx:];break
    def handle_data(self,data):
        self.stack[-1].text.append(data)
def public(path):
    return not any(x.startswith(".") or x in {"scripts","tools","tests","node_modules","vendor","fixtures","_includes","_layouts"} for x in path.parts)
def inventory(root):
    paths=[pathlib.Path(p) for p in subprocess.check_output(["git","-C",str(root),"ls-files","-z","*.html"]).decode().split("\0") if p]
    groups=collections.defaultdict(list); routes={}
    total=0; images=0; figures=0; editor=0; plain=0
    for p in paths:
        if not public(p):continue
        total+=1
        parser=Parser();parser.feed((root/p).read_text(encoding="utf-8",errors="replace"))
        nodes=list(parser.root.walk())
        page_images=[n for n in nodes if n.tag=="img"]
        images+=len(page_images)
        category=collections.Counter()
        for f in (n for n in nodes if n.tag=="figure"):
            nested=[n for n in f.walk() if n.tag=="figure"]
            # Count the outer prose component only; ordinary nested visuals separately.
            if any("ebs-illustrated-passage" in a.classes() for a in f.ancestors()):continue
            if not f.has("img"):continue
            figures+=1
            captions=[n for n in f.walk() if n.tag=="figcaption"]
            cls=f.classes()
            if "ebs-illustrated-passage" in cls:
                group="standard-prose";editor+=1
            elif any("ebs-prose-flow" in a.classes() for a in f.ancestors()):
                group="standard-flow";plain+=1
            elif captions:
                pp=f.parent
                sib=pp.children if pp else []
                pos=sib.index(f) if f in sib else -1
                near=(sib[max(0,pos-2):pos]+sib[pos+1:pos+3]) if pos>=0 else []
                group="caption-with-near-prose" if any(n.tag=="p" for n in near) else "caption-other"
            else:group="figure-uncaptioned"
            signature=group+" | "+f.label()+" | "+(f.parent.label() if f.parent else "")
            image=next((x for x in f.walk() if x.tag=="img"),None)
            data={"page":str(p),"src":image.attrs.get("src","") if image else "","caption":bool(captions),"id":f.attrs.get("id","")}
            groups[signature].append(data);category[group]+=1
        if category: routes[str(p)]=dict(category)
    summary={"pages":total,"images":images,"image_figures":figures,"standard_prose":editor,"standard_flow":plain,"figure_pages":len(routes)}
    print("EBS_INVENTORY "+json.dumps(summary))
    for k,v in sorted(groups.items(),key=lambda x:(-len(x[1]),x[0])):
        print("EBS_GROUP "+json.dumps({"signature":k,"count":len(v),"examples":v[:4]},ensure_ascii=False))
    result={"summary":summary,"groups":dict(groups),"routes":routes}
    return result
if __name__=="__main__":
    result=inventory(pathlib.Path.cwd())
    if len(sys.argv)>1:pathlib.Path(sys.argv[1]).write_text(json.dumps(result,ensure_ascii=False,indent=2))
