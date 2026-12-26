# Karta Zagreba

Skripte od podataka OpenStreetMapa slože `public/js/zagreb-karta.js` i slike tla i karte. Treba ih pokrenuti samo kad se mijenja raspored grada; igra ih ne koristi.

```bash
cd scripts/zagreb-karta
python3 -m venv v && v/bin/pip install numpy shapely pillow
curl --data-urlencode data@upit.overpassql https://overpass-api.de/api/interpreter -o osm.json
v/bin/python izvoz.py
cp zagreb-karta.js ../../public/js/zagreb-karta.js
cp maska.png ../../public/slike/zagreb-tlo.png
cp karta.png ../../public/slike/zagreb-karta.png
```

- `base.py`: učitavanje i preračun u mjere igre (1 jedinica = 2 m, ishodište je spomenik banu Jelačiću, -z je sjever)
- `karta.py`: visine terena, zgrade i hodna površina
- `izvoz.py`: pročelja, sudari, stabla, šetnice i slike

Podaci karte: © suradnici [OpenStreetMapa](https://www.openstreetmap.org/copyright), licenca ODbL 1.0.
