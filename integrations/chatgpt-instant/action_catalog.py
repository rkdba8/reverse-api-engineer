"""Parse observed public Action BE product cards; no network or credentials."""
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit
import json
import re
import sys

BASE = "https://www.action.com"
FIELDS = {"product-card-title":"name","product-card-description":"description","product-card-price-whole":"whole","product-card-price-fractional":"fraction","product-card-price-description":"unit_price","product-tag":"tag"}

class Catalog(HTMLParser):
    def __init__(self):
        super().__init__()
        self.products = []
        self.card = None
        self.stack = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        test = a.get("data-testid")
        if tag == "a" and test == "product-card-link":
            path = a.get("href","")
            if re.fullmatch(r"/fr-be/p/\d+/[\w%-]+/",path):
                self.card = {"url":urljoin(BASE,path)}
                self.stack = []
        if self.card is None:
            return
        if tag == "img" and test == "product-card-image":
            src = a.get("src","")
            if urlsplit(src).hostname == "asset.action.com":
                self.card["image"] = src
        if tag not in {"img","br","hr","input","source","wbr","meta","link","area","embed","param","col","base","track"}:
            self.stack.append((tag,FIELDS.get(test)))
    def handle_data(self,data):
        if self.card is not None:
            for _,field in reversed(self.stack):
                if field:
                    self.card[field] = self.card.get(field,"") + data
                    break
    def handle_endtag(self,tag):
        if self.card is None:
            return
        if tag == "a":
            c = self.card
            self.card = None
            self.stack = []
            whole, fraction = c.pop("whole","").strip(),c.pop("fraction","").strip()
            c["price_eur"] = int(whole)+int(fraction)/100 if whole.isdigit() and re.fullmatch(r"\d{2}",fraction) else None
            if c.get("name"):
                self.products.append(c)
            return
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

def parse(html):
    p=Catalog()
    p.feed(html)
    return p.products

if __name__ == "__main__":
    if len(sys.argv)>1:
        with open(sys.argv[1],encoding="utf-8") as f:
            print(json.dumps(parse(f.read()),ensure_ascii=False))
    else:
        fixture='<a data-testid="product-card-link" href="/fr-be/p/123/test/"><span data-testid="product-card-title">Test</span><span data-testid="product-card-price-whole">2</span><span data-testid="product-card-price-fractional">99</span></a>'
        assert parse(fixture)==[{"url":BASE+"/fr-be/p/123/test/","name":"Test","price_eur":2.99}]
        print("Action catalog parser fixture passed")
