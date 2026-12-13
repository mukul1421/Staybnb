"""Static seed content: lookups, people, places and listings. Prices are in rupees."""
from dataclasses import dataclass, field
from typing import NamedTuple

# group -> [(name, icon key)]
AMENITIES: dict[str, list[tuple[str, str]]] = {
    "Bathroom": [("Hair dryer", "hairdryer"), ("Hot water", "hotwater"), ("Shampoo", "shampoo")],
    "Bedroom and laundry": [("Washer", "washer"), ("Dryer", "dryer"), ("Iron", "iron")],
    "Entertainment": [("TV", "tv")],
    "Family": [("Crib", "crib")],
    "Heating and cooling": [
        ("Air conditioning", "ac"), ("Heating", "heating"), ("Indoor fireplace", "fireplace"),
    ],
    "Home safety": [
        ("Smoke alarm", "smoke"), ("Carbon monoxide alarm", "co"), ("First aid kit", "firstaid"),
    ],
    "Internet and office": [("Wifi", "wifi"), ("Dedicated workspace", "workspace")],
    "Kitchen and dining": [
        ("Kitchen", "kitchen"), ("Breakfast", "breakfast"), ("Coffee maker", "coffee"),
    ],
    "Outdoor": [("BBQ grill", "grill"), ("Garden", "garden"), ("Balcony", "balcony")],
    "Parking and facilities": [
        ("Free parking", "parking"), ("Pool", "pool"), ("Hot tub", "hottub"), ("Gym", "gym"),
        ("EV charger", "ev"),
    ],
    "Services": [("Self check-in", "key"), ("Smoking allowed", "smoking")],
    "Accessibility": [
        ("Step-free entry", "stepfree"), ("Accessible parking", "accessible"),
        ("Shower grab bar", "grabbar"),
    ],
}

CATEGORIES = [
    ("icons", "Icons"), ("amazing-views", "Amazing views"), ("trending", "Trending"),
    ("amazing-pools", "Amazing pools"), ("beachfront", "Beachfront"), ("cabins", "Cabins"),
    ("countryside", "Countryside"), ("tiny-homes", "Tiny homes"), ("treehouses", "Treehouses"),
    ("design", "Design"), ("lakefront", "Lakefront"), ("islands", "Islands"),
    ("camping", "Camping"), ("farms", "Farms"), ("castles", "Castles"), ("mansions", "Mansions"),
    ("luxe", "Luxe"), ("off-the-grid", "Off-the-grid"), ("surfing", "Surfing"),
    ("skiing", "Skiing"), ("national-parks", "National parks"),
    ("tropical", "Tropical"), ("desert", "Desert"), ("houseboats", "Houseboats"),
    ("a-frames", "A-frames"), ("rooms", "Rooms"), ("caves", "Caves"),
]


class Host(NamedTuple):
    name: str
    email: str
    years: int
    quality: str  # drives review scores: "top", "good" or "mixed"
    languages: list[str]
    bio: str


HOSTS = [
    Host("Priya Sharma", "host@staybnb.demo", 6, "top", ["English", "Hindi"],
         "Architect turned host. I restore old homes and love sharing the stories behind them."),
    Host("Arjun Mehta", "arjun@staybnb.demo", 5, "top", ["English", "Hindi"],
         "Mountain person, coffee roaster, and the guy who knows which trail to take at sunrise."),
    Host("Sofia Almeida", "sofia@staybnb.demo", 4, "top", ["English", "Portuguese"],
         "I grew up between Lisbon and Goa, and my homes have a little of both."),
    Host("Rohan Iyer", "rohan@staybnb.demo", 3, "good", ["English", "Tamil"],
         "Product designer who hosts on the side. Fast wifi is a promise."),
    Host("Camille Laurent", "camille@staybnb.demo", 7, "good", ["English", "French"],
         "Former bookseller. Every apartment of mine comes with a good reading chair."),
    Host("Kenji Watanabe", "kenji@staybnb.demo", 4, "good", ["English", "Japanese"],
         "I run small, quiet stays and keep a list of noodle shops for every guest."),
    Host("Meera Kapoor", "meera@staybnb.demo", 2, "mixed", ["English", "Hindi"],
         "Family-run homes where breakfast is always a little too much."),
    Host("Dev Malhotra", "dev@staybnb.demo", 0, "new", ["English", "Hindi"],
         "Just getting started as a host and excited to welcome my first guests."),
]

# What hosts write about guests.
HOST_REVIEWS = [
    "A lovely guest. Left the place spotless and was easy to reach.",
    "Friendly, on time and respectful of the house rules. Welcome back any time.",
    "Great communication from start to finish. I'd happily host them again.",
    "Quiet, tidy and considerate. Everything a host could ask for.",
]

GUESTS = [
    "Aarav Singh", "Ananya Rao", "Vikram Nair", "Isha Gupta", "Kabir Khan", "Neha Joshi",
    "Rahul Verma", "Tara Menon", "Aditya Kulkarni", "Zoya Ali", "Emma Wilson", "Liam Carter",
    "Noah Becker", "Olivia Martin", "Lucas Moreau", "Chloe Dubois", "Yuki Tanaka",
    "Haruto Sato", "Mateo Garcia", "Grace Kim", "Samuel Osei", "Ingrid Larsen",
]
DEMO_GUEST_EMAIL = "guest@staybnb.demo"


class Place(NamedTuple):
    """One listing: title, type, cover photo group, nightly price, bedrooms, categories."""

    title: str
    kind: str
    cover: str
    price: int
    bedrooms: int
    categories: str
    privacy: str = "entire"


@dataclass(frozen=True)
class City:
    name: str
    region: str
    country: str
    timezone: str
    lat: float
    lng: float
    blurb: str
    hosts: list[int]  # indexes into HOSTS, used in rotation
    places: list[Place] = field(default_factory=list)


IST = "Asia/Kolkata"

CITIES = [
    City("Goa", "Goa", "India", IST, 15.5553, 73.7517,
         "Beach shacks, scooter rides and slow seafood lunches, with the old Portuguese "
         "quarter a short drive away.", [0, 2, 6], [
        Place("Casa Azul, pool villa near Anjuna", "Villa", "villa", 14500, 4, "amazing-pools luxe trending"),
        Place("Palm-shaded beach cottage", "Cottage", "beach", 6200, 2, "beachfront tropical surfing"),
        Place("The White Courtyard House", "House", "villa", 11800, 3, "design amazing-pools"),
        Place("Jungle pool retreat in Assagao", "Villa", "resort", 18900, 5, "amazing-pools tropical luxe"),
        Place("Sunny studio, five minutes to Vagator", "Apartment", "living", 2900, 1, "trending surfing"),
        Place("Portuguese room with garden breakfast", "Guesthouse", "bedroom", 2100, 1, "rooms", "room"),
        Place("Cliffside suite above the sea", "Hotel", "resort", 9800, 1, "amazing-views beachfront"),
        Place("Artist's loft in Fontainhas", "Apartment", "living", 3700, 1, "design"),
    ]),
    City("Manali", "Himachal Pradesh", "India", IST, 32.2432, 77.1892,
         "Pine forest, river walks and cafes in Old Manali, with snow a short drive up the "
         "valley.", [1, 6, 1], [
        Place("Cedar cabin with a mountain view", "Cabin", "cabin", 5400, 2, "cabins amazing-views skiing"),
        Place("Riverside A-frame in the pines", "Cabin", "cabin", 4800, 1, "a-frames cabins off-the-grid"),
        Place("Snowline chalet with fireplace", "Chalet", "cabin", 12600, 4, "skiing amazing-views luxe"),
        Place("Apple orchard farmhouse", "Farm stay", "house", 4100, 3, "farms countryside"),
        Place("Old Manali attic room", "Guesthouse", "bedroom", 1500, 1, "rooms", "room"),
        Place("Stargazer tent above the valley", "Tent", "camp", 1900, 1, "camping off-the-grid amazing-views"),
        Place("The little red house on the hill", "Tiny home", "cabin", 3300, 1, "tiny-homes amazing-views"),
        Place("Timber lodge by the Beas", "House", "house", 8700, 4, "countryside national-parks"),
    ]),
    City("Jaipur", "Rajasthan", "India", IST, 26.9124, 75.7873,
         "Pink sandstone, rooftop thalis and block-print workshops, with Amber Fort at the "
         "edge of the city.", [0, 3, 6], [
        Place("Haveli suite near Hawa Mahal", "Heritage home", "bedroom", 5600, 1, "castles icons"),
        Place("Courtyard mansion with plunge pool", "Villa", "resort", 22500, 6, "mansions luxe amazing-pools"),
        Place("Block-print apartment in C-Scheme", "Apartment", "living", 2700, 2, "design"),
        Place("Desert-edge farm under big skies", "Farm stay", "house", 3900, 3, "desert farms countryside"),
        Place("Rooftop room with fort views", "Guesthouse", "bedroom", 1800, 1, "rooms amazing-views", "room"),
        Place("The Indigo House, calm and central", "House", "villa", 7400, 3, "design trending"),
        Place("Royal tent camp in the Aravallis", "Tent", "camp", 4600, 1, "camping desert"),
    ]),
    City("Udaipur", "Rajasthan", "India", IST, 24.5854, 73.7125,
         "Lakes, ghats and palace silhouettes at sunset. Most of the old city is best "
         "explored on foot.", [0, 6, 3], [
        Place("Lake Pichola palace suite", "Heritage home", "resort", 16800, 2, "lakefront castles icons"),
        Place("Boathouse on the quiet shore", "Houseboat", "cabin", 5900, 1, "houseboats lakefront"),
        Place("White house by Fateh Sagar", "House", "villa", 7900, 3, "lakefront design"),
        Place("Old city room with jharokha window", "Guesthouse", "bedroom", 1700, 1, "rooms", "room"),
        Place("Hilltop villa with infinity pool", "Villa", "villa", 19500, 4, "amazing-pools amazing-views luxe"),
        Place("Miniature painter's apartment", "Apartment", "living", 2600, 1, "trending"),
        Place("Countryside stay among the hills", "Farm stay", "house", 3400, 2, "countryside farms"),
    ]),
    City("Mumbai", "Maharashtra", "India", IST, 19.0596, 72.8295,
         "Bandra's cafes and sea-facing promenades, with local trains and taxis to everywhere "
         "else.", [3, 6, 0], [
        Place("Bandra loft with a reading nook", "Apartment", "living", 5200, 1, "design trending"),
        Place("Sea-facing flat on Carter Road", "Apartment", "living", 8900, 2, "amazing-views beachfront"),
        Place("Art Deco home near Marine Drive", "Apartment", "bedroom", 7600, 2, "icons design"),
        Place("Quiet room in a Juhu bungalow", "House", "bedroom", 2400, 1, "rooms", "room"),
        Place("Skyline penthouse in Worli", "Apartment", "living", 24000, 3, "luxe amazing-views"),
        Place("Compact studio for remote work", "Apartment", "bedroom", 3100, 1, "trending"),
        Place("Garden bungalow in Versova", "House", "house", 12400, 4, "mansions"),
    ]),
    City("Bengaluru", "Karnataka", "India", IST, 12.9716, 77.6412,
         "Tree-lined lanes, filter coffee and microbreweries in Indiranagar, with Cubbon Park "
         "for mornings.", [3, 7, 3], [
        Place("Plant-filled flat in Indiranagar", "Apartment", "living", 3400, 1, "trending design"),
        Place("Minimal 2BR near the metro", "Apartment", "living", 4300, 2, "trending"),
        Place("The Brick House, Koramangala", "House", "house", 8200, 3, "design"),
        Place("Garden room with private entry", "Guesthouse", "bedroom", 1600, 1, "rooms", "room"),
        Place("Workation suite with fast wifi", "Apartment", "bedroom", 2800, 1, "trending"),
        Place("Nandi Hills weekend farmhouse", "Farm stay", "house", 9600, 4, "farms countryside amazing-views"),
        Place("Modern villa with lap pool", "Villa", "villa", 15800, 4, "amazing-pools luxe"),
    ]),
    City("Rishikesh", "Uttarakhand", "India", IST, 30.1290, 78.3270,
         "Yoga at dawn, rafting by noon and the evening aarti on the ghats. The river is never "
         "far away.", [1, 7, 6], [
        Place("Ganga-view yoga retreat", "House", "house", 4700, 3, "amazing-views"),
        Place("Forest cabin near the rapids", "Cabin", "cabin", 3600, 1, "cabins national-parks"),
        Place("Riverbank camp with bonfire", "Tent", "camp", 1700, 1, "camping off-the-grid"),
        Place("Treetop stay in Tapovan", "Treehouse", "cabin", 4200, 1, "treehouses off-the-grid"),
        Place("Simple room by Laxman Jhula", "Guesthouse", "bedroom", 1200, 1, "rooms", "room"),
        Place("Hillside villa with valley deck", "Villa", "villa", 10800, 4, "amazing-views luxe"),
        Place("Himalayan glass-front studio", "Apartment", "bedroom", 3800, 1, "design amazing-views"),
    ]),
    City("Chandigarh", "Chandigarh", "India", IST, 30.7333, 76.7794,
         "Le Corbusier's planned city: wide avenues, the Rock Garden and a sunset lap around "
         "Sukhna Lake.", [0, 1, 7], [
        Place("Modernist home in Sector 8", "House", "house", 5100, 3, "design icons"),
        Place("Garden suite near Sukhna Lake", "Guesthouse", "bedroom", 2900, 1, "lakefront"),
        Place("Earthy 2BR homestay, city centre", "House", "bedroom", 4400, 2, "trending"),
        Place("Family villa with a big lawn", "Villa", "villa", 9900, 4, "mansions"),
        Place("Sunlit flat by the Rock Garden", "Apartment", "living", 2500, 1, "trending"),
        Place("Penthouse with Shivalik views", "Apartment", "living", 6800, 2, "amazing-views"),
        Place("Cosy room for solo travellers", "House", "bedroom", 1400, 1, "rooms", "room"),
    ]),
    City("Paris", "Ile-de-France", "France", "Europe/Paris", 48.8584, 2.3600,
         "Le Marais has bakeries, galleries and the Seine within a ten-minute walk.", [4], [
        Place("Le Marais apartment with balcony", "Apartment", "living", 16500, 1, "icons trending"),
        Place("Montmartre artist's atelier", "Loft", "living", 14200, 1, "design amazing-views"),
        Place("Left Bank flat full of books", "Apartment", "bedroom", 19800, 2, "icons"),
        Place("Canal Saint-Martin studio", "Apartment", "bedroom", 9700, 1, "trending"),
    ]),
    City("Tokyo", "Tokyo", "Japan", "Asia/Tokyo", 35.6618, 139.7041,
         "Shibuya's lights on one side, quiet residential lanes and tiny izakayas on the "
         "other.", [5], [
        Place("Calm wooden house in Yanaka", "House", "bedroom", 13400, 2, "design"),
        Place("Shibuya micro-apartment", "Apartment", "living", 7800, 1, "tiny-homes trending"),
        Place("Shimokitazawa music loft", "Loft", "living", 10900, 1, "design trending"),
        Place("Tatami room with garden view", "Guesthouse", "bedroom", 6100, 1, "rooms", "room"),
    ]),
    City("Ubud", "Bali", "Indonesia", "Asia/Makassar", -8.5069, 115.2625,
         "Rice terraces, temple ceremonies and warungs, all a short scooter ride apart.", [2, 5], [
        Place("Rice-terrace villa with pool", "Villa", "resort", 12900, 2, "amazing-pools tropical islands"),
        Place("Bamboo hideaway in the jungle", "Treehouse", "bedroom", 7300, 1, "treehouses tropical"),
        Place("Teak joglo with open-air bath", "House", "bedroom", 8800, 2, "design islands"),
        Place("Poolside bungalow near the centre", "Bungalow", "resort", 5500, 1, "tropical"),
    ]),
    City("Lisbon", "Lisbon", "Portugal", "Europe/Lisbon", 38.7139, -9.1334,
         "Tiled facades, steep lanes and miradouros. The tram stops around the corner.", [2], [
        Place("Alfama flat with river light", "Apartment", "living", 9200, 1, "amazing-views icons"),
        Place("Tiled townhouse in Graca", "Townhouse", "living", 15400, 3, "design"),
        Place("Surfer's apartment in Cais do Sodre", "Apartment", "bedroom", 7100, 1, "surfing trending"),
        Place("Principe Real garden suite", "Guesthouse", "bedroom", 8300, 1, "countryside"),
    ]),
    City("Santorini", "South Aegean", "Greece", "Europe/Athens", 36.4618, 25.3753,
         "Whitewashed lanes over the caldera, with Oia's sunset viewpoint nearby.", [4, 2], [
        Place("Cave house above the caldera", "Cave", "cycladic", 28500, 1, "caves amazing-views islands"),
        Place("Blue-dome suite with terrace", "Cycladic home", "cycladic", 34000, 2, "icons islands luxe"),
        Place("Windmill stay in Oia", "Windmill", "cycladic", 41500, 2, "icons amazing-views"),
        Place("Cliff villa with plunge pool", "Villa", "resort", 58000, 4, "luxe amazing-pools islands"),
    ]),
    City("New York", "New York", "United States", "America/New_York", 40.7205, -73.9950,
         "SoHo galleries, Village jazz and late-night slices. The subway is two blocks "
         "away.", [4, 3], [
        Place("SoHo loft with cast-iron windows", "Loft", "living", 32000, 2, "design icons"),
        Place("Brooklyn brownstone garden floor", "Townhouse", "living", 21500, 2, "trending"),
        Place("East Village walk-up studio", "Apartment", "bedroom", 14800, 1, "trending"),
        Place("Harlem room in a family home", "Townhouse", "bedroom", 7900, 1, "rooms", "room"),
    ]),
]

DESCRIPTIONS = {
    "cabin": "Wake up to birdsong and filtered light through the trees. The cabin is warm, "
             "wood-lined and simple in the best way, with a deck made for long breakfasts.",
    "camp": "Canvas walls, a proper bed and a sky full of stars. Evenings start at the fire pit "
            "and mornings start whenever the sun says so.",
    "villa": "Generous rooms open on to the pool and garden, so the day moves easily between "
             "inside and out. There's space for everyone and a quiet corner when you need one.",
    "resort": "Shaded loungers, warm stone and water in every direction. Come here to slow down, "
              "swim a little and eat well.",
    "beach": "Leave your shoes at the door. The sand starts a few steps away and the sea is the "
             "only soundtrack you'll need.",
    "house": "A whole home with a garden, a big kitchen and a table long enough for everyone. "
             "It's quiet at night and close to the good stuff by day.",
    "bedroom": "Crisp linen, soft lamps and a bed you won't want to leave. We've kept the space "
               "uncluttered so it feels like a deep breath.",
    "living": "Sunlight, plants and furniture you can actually relax on. It's an easy base for "
              "exploring, with everything you need to cook, work and rest.",
    "cycladic": "Thick white walls, curved ceilings and a terrace hanging over the blue. Stay in "
                "for sunset. You already have the best seat.",
}

REVIEW_OPENERS = {
    5: ["One of the best stays we've had.", "Absolutely loved this place.",
        "Even better than the photos.", "We didn't want to leave.", "Such a special home.",
        "Perfect base for our trip."],
    4: ["Really enjoyable stay overall.", "Good value and well looked after.",
        "Lovely place with a few small things to fix.", "We had a nice time here."],
    3: ["Decent stay, but not quite what we expected.", "Fine for a short trip."],
}
REVIEW_DETAILS = {
    5: ["The {kind} was spotless and the beds were really comfortable.",
        "{host} replied within minutes and had great local recommendations.",
        "The view in the morning was worth the trip alone.",
        "Check-in was effortless and everything was explained clearly.",
        "The kitchen had everything we needed to cook.",
        "It was quiet at night, so we slept better than at home.",
        "The location made it easy to walk to cafes and restaurants.",
        "The wifi was fast enough for two people working remotely."],
    4: ["The location was great, although the street was a little noisy at night.",
        "The {kind} was clean, but the shower pressure could be better.",
        "{host} was friendly and quick to help when we had a question.",
        "The wifi dropped once or twice but mostly worked well."],
    3: ["The bathroom needed a deeper clean.",
        "It took a while to get an answer about check-in.",
        "The photos make the rooms look larger than they are."],
}
REVIEW_CLOSERS = {
    5: ["We'll be back.", "Highly recommend.", "Thank you, {host}!", "Book it while you can."],
    4: ["Would stay again.", "Recommended for {city}.", "Thanks, {host}."],
    3: ["Okay for the price.", "The area itself is lovely."],
}
