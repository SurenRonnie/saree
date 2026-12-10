// Launch catalogue: two or more sarees for every saree type / fabric that had fewer than two.
// Each entry: name, categories, colour, prices (₹), weave facts, `about` (product-specific copy)
// and `look` (what the AI illustration must show). build-sarees.mjs turns these into import rows.

export const SAREES = [
  // ── Gadwal ──
  { n: "Kumkum Red Gadwal Silk Cotton", t: ["gadwal", "handloom", "zari-work"], m: ["cotton-silk"], o: ["festive", "traditional", "wedding"], c: "red", shade: "Kumkum Red", hex: "#b3202a", p: 6490, mrp: 9290, fam: "silk", pat: "Butta", border: "Contrast border", weaving: "Handloom", emb: "Tested zari",
    fab: "Gadwal Silk Cotton", zari: "Tested gold zari", weave: "Interlocked (kupadam) silk border on a cotton body · zari buttas",
    about: "Woven the Gadwal way, with a fine cotton body interlocked to a pure-silk border and pallu, so it feels light yet carries the shine of a silk saree. Small gold zari buttas are scattered across a kumkum red body framed by a mustard-gold temple border.",
    look: "kumkum red body with tiny gold zari buttas, wide mustard and gold silk border with temple motifs, rich gold zari pallu" },
  { n: "Parrot Green Gadwal Pure Silk", t: ["gadwal", "handloom", "zari-work"], m: ["pure-silk"], o: ["wedding", "festive", "traditional"], c: "green", shade: "Parrot Green", hex: "#3f8f3a", p: 14990, mrp: 21500, fam: "silk", pat: "Temple", border: "Temple border", weaving: "Handloom", emb: "Tested zari",
    fab: "Gadwal Pure Silk", zari: "Tested gold zari", weave: "Handloom silk · korvai temple border · heavy zari pallu",
    about: "A parrot green Gadwal in pure silk with a deep rani-pink temple border joined by the korvai technique. The pallu is woven densely in gold zari with mango and annam (swan) motifs, a classic choice for weddings.",
    look: "parrot green silk body, contrasting rani pink temple gopuram border, dense gold zari pallu with mango and swan motifs" },

  // ── Uppada ──
  { n: "Rani Pink Uppada Jamdani Silk", t: ["uppada", "handloom", "zari-work"], m: ["pure-silk"], o: ["wedding", "festive", "party-wear"], c: "pink", shade: "Rani Pink", hex: "#d63f7a", p: 11990, mrp: 16990, fam: "silk", pat: "Butta", border: "Zari border", weaving: "Handloom", emb: "Tested zari",
    fab: "Uppada Silk", zari: "Tested gold zari", weave: "Jamdani extra-weft technique · featherlight silk",
    about: "Uppada sarees from the coast of Andhra Pradesh are woven with the jamdani technique, where each zari motif is inserted by hand. This rani pink saree is featherlight with gold lotus buttas and a slim zari border.",
    look: "rani pink sheer lightweight silk with small gold zari lotus buttas woven jamdani style, slim gold border, gold zari pallu" },
  { n: "Champagne Gold Uppada Tissue Silk", t: ["uppada", "handloom", "zari-work"], m: ["tissue"], o: ["wedding", "reception", "engagement"], c: "gold", shade: "Champagne Gold", hex: "#c9a85c", p: 13490, mrp: 18990, fam: "silk", pat: "Jaal", border: "Zari border", weaving: "Handloom", emb: "Tested zari",
    fab: "Uppada Tissue Silk", zari: "Tested gold and silver zari", weave: "Tissue silk woven with jamdani motifs",
    about: "Tissue silk shimmers with zari in the weft, and this Uppada adds a jamdani jaal of tiny motifs across the body. The champagne gold glow photographs beautifully at receptions and engagements.",
    look: "shimmering champagne gold tissue silk with fine woven jamdani jaal, metallic sheen, gold and silver zari border" },

  // ── Arani silk ──
  { n: "Royal Purple Arani Silk", t: ["arani-silk", "zari-work"], m: ["pure-silk"], o: ["festive", "traditional", "wedding"], c: "purple", shade: "Royal Purple", hex: "#5b2a86", p: 7490, mrp: 10990, fam: "silk", pat: "Butta", border: "Zari border", weaving: "Handloom", emb: "Tested zari",
    fab: "Arani Silk", zari: "Tested gold zari", weave: "Arani pattu · zari buttas · contrast pallu",
    about: "Arani in Tamil Nadu weaves silk that is lighter and easier to wear than a heavy Kanjivaram, at a gentler price. This royal purple saree has gold rudraksha buttas, a zari border and a contrast mustard pallu.",
    look: "royal purple silk with small gold rudraksha buttas, gold zari border, contrast mustard yellow pallu with zari stripes" },
  { n: "Peacock Blue Arani Soft Silk", t: ["arani-silk", "zari-work"], m: ["soft-silk"], o: ["festive", "party-wear", "traditional"], c: "blue", shade: "Peacock Blue", hex: "#1f5f8b", p: 6290, mrp: 8990, fam: "silk", pat: "Checks", border: "Zari border", weaving: "Handloom", emb: "Tested zari",
    fab: "Arani Soft Silk", zari: "Tested gold zari", weave: "Soft silk with zari kattam (checks)",
    about: "A peacock blue Arani soft silk with fine zari kattam checks across the body. It drapes softly and is light enough for a full day of festivities.",
    look: "peacock blue soft silk with fine gold zari checks across the body, gold zari border, peacock blue and gold pallu" },

  // ── Baluchari ──
  { n: "Maroon Baluchari Silk with Story Pallu", t: ["baluchari", "handloom"], m: ["pure-silk"], o: ["wedding", "festive", "traditional"], c: "maroon", shade: "Deep Maroon", hex: "#7a1f2b", p: 12990, mrp: 18490, fam: "silk", pat: "Butta", border: "Contrast border", weaving: "Handloom", emb: "Thread work",
    fab: "Baluchari Silk", zari: "Resham (silk thread) motifs", weave: "Jacquard handloom · narrative pallu panels",
    about: "Baluchari sarees from Bishnupur, West Bengal tell stories on the pallu. Panels woven in silk thread show scenes framed in rows. This deep maroon saree has a cream-and-gold storytelling pallu and small floral buttas on the body.",
    look: "deep maroon silk body with small floral buttas, wide pallu of rectangular woven panels showing figurative scenes in cream, gold and orange silk thread" },
  { n: "Mustard Tussar Baluchari", t: ["baluchari", "handloom"], m: ["tussar-silk"], o: ["festive", "traditional"], c: "yellow", shade: "Mustard", hex: "#c9962b", p: 10990, mrp: 15490, fam: "silk", pat: "Floral", border: "Contrast border", weaving: "Handloom", emb: "Thread work",
    fab: "Tussar Baluchari", zari: "Resham (silk thread) motifs", weave: "Handloom tussar · woven paisley and figure panels",
    about: "The natural slub of tussar silk gives this Baluchari a matte, earthy texture. Mustard ground, a deep green border and a pallu of woven paisleys and dancing figures.",
    look: "mustard yellow tussar silk with natural slub texture, deep green border, pallu with woven paisleys and small dancing figure panels in silk thread" },

  // ── Maheshwari ──
  { n: "Mint Maheshwari Silk Cotton", t: ["maheshwari", "handloom"], m: ["cotton-silk"], o: ["office-wear", "casual-wear", "festive"], c: "green", shade: "Mint", hex: "#9ccfb3", p: 3290, mrp: 4690, fam: "light", pat: "Stripes", border: "Zari border", weaving: "Handloom", emb: "Tested zari",
    fab: "Maheshwari Silk Cotton", zari: "Tested gold zari border", weave: "Silk-cotton handloom · reversible border (bugdi)",
    about: "Maheshwari sarees from Madhya Pradesh are known for their light silk-cotton weave and reversible borders. This mint saree has a fine stripe pallu and a slim gold zari border, crisp enough for the office.",
    look: "mint green sheer silk cotton with a slim gold zari border, pallu with fine horizontal stripes in mint, white and gold" },
  { n: "Coral Maheshwari with Tissue Pallu", t: ["maheshwari", "handloom", "zari-work"], m: ["cotton-silk"], o: ["festive", "office-wear", "traditional"], c: "orange", shade: "Coral", hex: "#ef7d5b", p: 3490, mrp: 4990, fam: "light", pat: "Checks", border: "Zari border", weaving: "Handloom", emb: "Tested zari",
    fab: "Maheshwari Silk Cotton", zari: "Tested gold zari", weave: "Small checks · tissue zari pallu",
    about: "Small woven checks cover a coral body, finished with a gold tissue pallu. A light, airy Maheshwari for festive mornings and long work days.",
    look: "coral orange silk cotton with tiny woven checks, slim gold border, shimmering gold tissue pallu" },

  // ── Pochampally ──
  { n: "Indigo Pochampally Ikat Silk", t: ["pochampally", "handloom"], m: ["pure-silk"], o: ["festive", "party-wear", "traditional"], c: "blue", shade: "Indigo", hex: "#2b3f7e", p: 9990, mrp: 14290, fam: "silk", pat: "Ikat", border: "Contrast border", weaving: "Handloom", emb: "None",
    fab: "Pochampally Ikat Silk", zari: "No zari", weave: "Double ikat · yarn tie-dyed before weaving",
    about: "In Pochampally, Telangana, the yarn is tie-dyed before it goes on the loom, so the geometric pattern appears as it is woven. Indigo with crisp white and red diamonds, a bold modern ikat.",
    look: "indigo blue silk with bold geometric ikat diamond pattern in white and red, slightly blurred ikat edges, contrasting red border" },
  { n: "Black and White Pochampally Ikat Cotton", t: ["pochampally", "handloom"], m: ["cotton"], o: ["office-wear", "casual-wear", "daily-wear"], c: "black", shade: "Black & Ivory", hex: "#1d1d1f", p: 2890, mrp: 4190, fam: "light", pat: "Ikat", border: "Contrast border", weaving: "Handloom", emb: "None",
    fab: "Pochampally Ikat Cotton", zari: "No zari", weave: "Handloom cotton ikat",
    about: "A graphic black and ivory ikat in breathable handloom cotton. Smart enough for meetings and comfortable enough for every day.",
    look: "black cotton saree with ivory white geometric ikat chevrons and diamonds, ivory and red border" },

  // ── Bandhani ──
  { n: "Red Gharchola Bandhani Georgette", t: ["bandhani", "zari-work"], m: ["georgette"], o: ["wedding", "festive", "bridal"], c: "red", shade: "Bridal Red", hex: "#c0172b", p: 3990, mrp: 5690, fam: "light", pat: "Printed", border: "Zari border", weaving: "Printed", emb: "Tested zari",
    fab: "Bandhani Georgette", zari: "Zari grid (gharchola)", weave: "Hand-tied bandhani dots · zari grid",
    about: "Gharchola is the Gujarati wedding bandhani: a red base divided into squares by zari lines, each square filled with tiny tie-dyed dots. Light georgette makes it easy to drape for long ceremonies.",
    look: "bright red georgette with a gold zari grid of squares, each square filled with tiny white and yellow bandhani tie-dye dots, gold border" },
  { n: "Sunshine Yellow Bandhani Chiffon", t: ["bandhani"], m: ["chiffon"], o: ["festive", "party-wear", "casual-wear"], c: "yellow", shade: "Sunshine Yellow", hex: "#f2c230", p: 2790, mrp: 3990, fam: "light", pat: "Printed", border: "Lace border", weaving: "Printed", emb: "None",
    fab: "Bandhani Chiffon", zari: "Gota lace border", weave: "Tie-dyed bandhani dots",
    about: "Thousands of tiny tie-dyed dots form flowers on a sunshine yellow chiffon, edged with gota lace. Bright, breezy, made for haldi and mehendi.",
    look: "sunshine yellow sheer chiffon covered in tiny tie-dye bandhani dots forming floral circles in red and green, gold gota lace edge" },

  // ── Kalamkari ──
  { n: "Indigo Pen Kalamkari Cotton", t: ["kalamkari"], m: ["cotton"], o: ["office-wear", "casual-wear", "daily-wear"], c: "blue", shade: "Indigo", hex: "#2a3d66", p: 2490, mrp: 3590, fam: "light", pat: "Floral", border: "Contrast border", weaving: "Hand painted", emb: "None",
    fab: "Kalamkari Cotton", zari: "No zari", weave: "Pen kalamkari · natural dyes",
    about: "Kalamkari means 'pen work'. Artisans draw the motifs with a bamboo pen and fill them with natural dyes. Indigo ground with a mustard and rust tree-of-life pallu.",
    look: "indigo cotton saree with hand-painted kalamkari floral vines in mustard, rust and cream, pallu showing a hand-drawn tree of life" },
  { n: "Rust Kalamkari Linen", t: ["kalamkari", "printed"], m: ["linen"], o: ["office-wear", "casual-wear"], c: "orange", shade: "Rust", hex: "#a8502c", p: 3290, mrp: 4690, fam: "light", pat: "Paisley", border: "Thin border", weaving: "Hand block printed", emb: "None",
    fab: "Kalamkari Linen", zari: "Silver zari edge", weave: "Block-printed kalamkari on linen",
    about: "Kalamkari motifs block-printed on crisp linen give a relaxed, textured drape. Rust with black and cream paisleys and a slim silver zari edge.",
    look: "rust orange textured linen saree with block printed kalamkari paisleys in black and cream, thin silver zari edge" },

  // ── Madurai Sungudi ──
  { n: "Temple Red Madurai Sungudi Cotton", t: ["madurai-sungudi"], m: ["cotton"], o: ["daily-wear", "traditional", "casual-wear"], c: "red", shade: "Temple Red", hex: "#b52a2a", p: 1490, mrp: 2190, fam: "light", pat: "Butta", border: "Contrast border", weaving: "Printed", emb: "None",
    fab: "Madurai Sungudi Cotton", zari: "No zari", weave: "Tie-dyed sungudi dots on soft cotton",
    about: "Sungudi is Madurai's own tie-dye: tiny white dots tied by hand in patterns across soft cotton. A temple red classic for everyday wear and temple visits.",
    look: "temple red soft cotton saree with tiny white tie-dyed sungudi dots arranged in rows and circles, black and yellow border" },
  { n: "Turmeric Sungudi Mul Cotton", t: ["madurai-sungudi"], m: ["muslin"], o: ["daily-wear", "casual-wear", "festive"], c: "yellow", shade: "Turmeric", hex: "#e0a526", p: 1390, mrp: 1990, fam: "light", pat: "Butta", border: "Contrast border", weaving: "Printed", emb: "None",
    fab: "Sungudi Mul Cotton", zari: "No zari", weave: "Sungudi dots on fine mul cotton",
    about: "Fine mul cotton is soft and airy, ideal for the Madurai heat. Turmeric yellow scattered with white sungudi dots and a maroon border.",
    look: "turmeric yellow fine mul cotton with small white sungudi tie-dye dots, maroon border" },

  // ── Sambalpuri ──
  { n: "Maroon Sambalpuri Bomkai Cotton", t: ["sambalpuri", "handloom"], m: ["cotton"], o: ["festive", "traditional", "office-wear"], c: "maroon", shade: "Maroon", hex: "#6e1b23", p: 3490, mrp: 4990, fam: "light", pat: "Ikat", border: "Temple border", weaving: "Handloom", emb: "Thread work",
    fab: "Sambalpuri Cotton", zari: "No zari", weave: "Bandha (ikat) with bomkai border",
    about: "Odisha's Sambalpuri weavers tie-dye the yarn (bandha) to create motifs like the shankha (conch), chakra and phula (flower). Maroon with an ivory and black temple border.",
    look: "maroon handloom cotton with ikat motifs of conch shells and wheels in ivory and black, ivory and black temple border" },
  { n: "Bottle Green Sambalpuri Pata Silk", t: ["sambalpuri", "handloom"], m: ["pure-silk"], o: ["wedding", "festive", "traditional"], c: "green", shade: "Bottle Green", hex: "#1f6b4a", p: 11490, mrp: 16490, fam: "silk", pat: "Ikat", border: "Contrast border", weaving: "Handloom", emb: "None",
    fab: "Sambalpuri Pata Silk", zari: "No zari", weave: "Silk ikat (pata) · woven pallu",
    about: "Pata is the silk version of Sambalpuri ikat. Bottle green with a red border and an ikat pallu of fish, flower and conch motifs.",
    look: "bottle green silk with red border, ikat pallu with fish, flower and conch motifs in red, white and gold-yellow" },

  // ── Kuppadam ──
  { n: "Mango Yellow Kuppadam Pattu", t: ["kuppadam", "handloom", "zari-work"], m: ["pure-silk"], o: ["festive", "wedding", "traditional"], c: "yellow", shade: "Mango Yellow", hex: "#f0b323", p: 8490, mrp: 11990, fam: "silk", pat: "Butta", border: "Temple border", weaving: "Handloom", emb: "Tested zari",
    fab: "Kuppadam Silk", zari: "Tested gold zari", weave: "Kupadam (interlocked) border · zari temple design",
    about: "Kuppadam sarees from Andhra Pradesh join the border to the body with an interlocking weft, giving a strong, seamless temple border. Mango yellow with a magenta and gold border.",
    look: "mango yellow silk with small gold buttas, magenta and gold temple border with interlocked zig-zag joint, rich zari pallu" },
  { n: "Lilac Kuppadam Silk Cotton", t: ["kuppadam", "handloom"], m: ["cotton-silk"], o: ["office-wear", "festive", "casual-wear"], c: "purple", shade: "Lilac", hex: "#b39ad1", p: 3990, mrp: 5690, fam: "light", pat: "Solid", border: "Zari border", weaving: "Handloom", emb: "Tested zari",
    fab: "Kuppadam Silk Cotton", zari: "Tested gold zari border", weave: "Silk-cotton with kupadam zari border",
    about: "A soft lilac silk-cotton Kuppadam with a gold zari temple border. Light and comfortable with a festive finish.",
    look: "plain soft lilac silk cotton body, gold zari temple border, gold striped pallu" },

  // ── Paithani ──
  { n: "Peacock Pallu Paithani Silk", t: ["paithani", "handloom", "zari-work"], m: ["pure-silk"], o: ["wedding", "bridal", "festive"], c: "multicolour", shade: "Peacock Teal & Pink", hex: "#2e7d7a", p: 18990, mrp: 26990, fam: "silk", pat: "Butta", border: "Zari border", weaving: "Handloom", emb: "Tested zari",
    fab: "Paithani Silk", zari: "Tested gold zari", weave: "Tapestry weave · peacock (mor) pallu",
    about: "Paithani from Yeola, Maharashtra is woven like a tapestry, so the pallu motifs look the same on both sides. A teal body that turns pink in the light, with the iconic gold pallu of dancing peacocks.",
    look: "teal silk with pink shot sheen, small gold coin buttas, wide gold zari pallu with colourful woven peacocks in green, pink and blue, oblique zari border" },

  // ── Patola ──
  { n: "Rajkot Patola Silk", t: ["patola", "handloom"], m: ["pure-silk"], o: ["wedding", "festive", "traditional"], c: "red", shade: "Crimson", hex: "#b0263a", p: 15990, mrp: 22990, fam: "silk", pat: "Ikat", border: "Contrast border", weaving: "Handloom", emb: "None",
    fab: "Rajkot Patola Silk", zari: "No zari", weave: "Single ikat · Gujarat patola design",
    about: "Rajkot patola uses single ikat, dyeing the weft before weaving, to create the geometric elephant, parrot and flower patterns Gujarat is famous for. Crimson with green, yellow and white.",
    look: "crimson silk with intricate geometric patola ikat grid of elephants, parrots and flowers in green, yellow and white, patterned border" },

  // ── Mysore silk ──
  { n: "Bottle Green Mysore Crepe Silk", t: ["mysore-silk"], m: ["crepe"], o: ["festive", "office-wear", "party-wear"], c: "green", shade: "Bottle Green", hex: "#1e5a3c", p: 11990, mrp: 15990, fam: "silk", pat: "Solid", border: "Zari border", weaving: "Powerloom", emb: "Pure zari",
    fab: "Mysore Crepe Silk", zari: "Gold zari border", weave: "Crepe de chine silk · zari border",
    about: "Mysore silk is a smooth crepe silk with a soft, liquid drape and a gold zari border, simple and elegant. Bottle green that looks rich in both daylight and evening light.",
    look: "smooth bottle green crepe silk with a soft liquid sheen, plain body, slim gold zari border, gold zari pallu edge" },

  // ── Chanderi ──
  { n: "Powder Blue Chanderi Silk Butta", t: ["chanderi", "handloom", "zari-work"], m: ["chanderi-silk"], o: ["office-wear", "festive", "casual-wear"], c: "blue", shade: "Powder Blue", hex: "#a9c6e0", p: 3890, mrp: 5490, fam: "light", pat: "Butta", border: "Zari border", weaving: "Handloom", emb: "Tested zari",
    fab: "Chanderi Silk", zari: "Tested gold zari", weave: "Sheer chanderi · coin buttas",
    about: "Chanderi's sheer, glassy weave keeps it cool and light. Powder blue with gold coin buttas and a zari border.",
    look: "sheer powder blue chanderi silk with small gold coin buttas, slim gold zari border, pallu with gold zari stripes" },

  // ── Chettinad ──
  { n: "Mustard Checks Chettinad Cotton", t: ["chettinad", "handloom"], m: ["cotton"], o: ["office-wear", "daily-wear", "casual-wear"], c: "yellow", shade: "Mustard", hex: "#c99a2e", p: 1890, mrp: 2690, fam: "light", pat: "Checks", border: "Contrast border", weaving: "Handloom", emb: "None",
    fab: "Chettinad Cotton", zari: "No zari", weave: "Kandangi checks · thick contrast border",
    about: "Chettinad (kandangi) cotton is known for bold checks and broad contrast borders. Mustard with black checks and a deep red border, sturdy and easy to care for.",
    look: "mustard yellow handloom cotton with bold black checks, broad deep red border, striped pallu" },

  // ── Kerala kasavu ──
  { n: "Kerala Kasavu Gold Border Saree", t: ["kerala-kasavu", "handloom", "zari-work"], m: ["cotton"], o: ["festive", "traditional"], c: "beige", shade: "Off-white & Gold", hex: "#efe3c8", p: 2790, mrp: 3990, fam: "light", pat: "Solid", border: "Zari border", weaving: "Handloom", emb: "Tested zari",
    fab: "Kerala Kasavu Cotton", zari: "Tested gold zari (kasavu)", weave: "Handloom cotton · kasavu border",
    about: "The off-white kasavu with its gold border is Kerala's festive signature for Onam and Vishu. Soft handloom cotton with a broad gold kasavu border and pallu.",
    look: "off-white cream handloom cotton saree with broad shining gold zari kasavu border and gold pallu stripes" },

  // ── Jamdani ──
  { n: "Ivory Dhakai Jamdani Muslin", t: ["jamdani", "handloom"], m: ["muslin"], o: ["festive", "party-wear", "traditional"], c: "white", shade: "Ivory", hex: "#f4f1ea", p: 6490, mrp: 8990, fam: "light", pat: "Floral", border: "Contrast border", weaving: "Handloom", emb: "Thread work",
    fab: "Jamdani Muslin", zari: "Thread motifs", weave: "Jamdani extra-weft motifs on fine muslin",
    about: "Jamdani motifs are woven in by hand, thread by thread, on fine muslin, so they seem to float on the sheer fabric. Ivory with grey-blue and gold floral motifs.",
    look: "sheer ivory muslin with floating woven jamdani floral motifs in grey-blue and soft gold thread, delicate patterned border" },

  // ── Venkatagiri ──
  { n: "Rose Pink Venkatagiri Cotton", t: ["venkatagiri", "handloom", "zari-work"], m: ["cotton"], o: ["office-wear", "festive", "casual-wear"], c: "pink", shade: "Rose Pink", hex: "#e9a3b8", p: 3290, mrp: 4690, fam: "light", pat: "Butta", border: "Zari border", weaving: "Handloom", emb: "Tested zari",
    fab: "Venkatagiri Cotton", zari: "Tested gold zari", weave: "Fine count cotton · zari buttas",
    about: "Venkatagiri, near Nellore, weaves very fine cotton that is soft and almost silky. Rose pink with gold zari buttas and a woven zari border.",
    look: "fine soft rose pink cotton with small gold zari buttas, gold zari border, gold patterned pallu" },

  // ── Sequin ──
  { n: "Midnight Black Sequin Net Saree", t: ["sequin", "designer"], m: ["net"], o: ["party-wear", "reception", "engagement"], c: "black", shade: "Midnight Black", hex: "#141416", p: 3890, mrp: 5990, fam: "light", pat: "Jaal", border: "Embroidered border", weaving: "Hand-embroidered", emb: "Sequins",
    fab: "Sequin Net", zari: "Sequin jaal", weave: "Soft net with all-over sequin embroidery",
    about: "An all-over sequin jaal on soft black net catches the light at every step. Made for cocktail nights, receptions and sangeet.",
    look: "black soft net saree covered in sparkling black and silver sequin jaal embroidery, glamorous, sequin border" },

  // ── Ruffle ──
  { n: "Wine Ruffle Satin Saree", t: ["ruffle", "ready-to-wear", "designer"], m: ["satin"], o: ["party-wear", "reception"], c: "maroon", shade: "Wine", hex: "#6b1830", p: 2690, mrp: 3990, fam: "light", pat: "Solid", border: "No border", weaving: "Powerloom", emb: "None",
    fab: "Satin", zari: "No zari", weave: "Satin with layered ruffle hem",
    about: "Glossy wine satin finished with soft layered ruffles along the hem and pallu. A modern party saree that drapes quickly.",
    look: "glossy wine red satin saree with soft layered ruffles along the hem and pallu edge, modern party look" },

  // ── Fabrics with no sarees yet ──
  { n: "Natural Tussar Hand-painted Madhubani", t: ["handloom", "designer"], m: ["tussar-silk"], o: ["festive", "party-wear", "office-wear"], c: "beige", shade: "Natural Tussar", hex: "#d9c19a", p: 5990, mrp: 8490, fam: "silk", pat: "Abstract", border: "Contrast border", weaving: "Hand painted", emb: "None",
    fab: "Tussar Silk", zari: "No zari", weave: "Handloom tussar · hand-painted Madhubani art",
    about: "Natural beige tussar silk hand-painted with Madhubani fish and peacock motifs in black, red and green. Each piece is painted by hand, so details vary.",
    look: "natural beige tussar silk with slub texture, hand-painted Madhubani folk art fish and peacocks in black, red and green along the border and pallu" },
  { n: "Teal Raw Silk Zari Border", t: ["zari-work", "designer"], m: ["raw-silk"], o: ["festive", "party-wear", "reception"], c: "green", shade: "Teal", hex: "#1f6f6f", p: 4990, mrp: 7290, fam: "silk", pat: "Solid", border: "Zari border", weaving: "Powerloom", emb: "Tested zari",
    fab: "Raw Silk", zari: "Tested gold zari", weave: "Raw silk · broad zari border",
    about: "Raw silk has a crisp, slightly textured hand that holds pleats well. Deep teal with a broad gold zari border and pallu.",
    look: "deep teal raw silk with subtle slub texture, broad gold zari border, gold zari pallu" },
  { n: "Magenta Raw Silk Embroidered Saree", t: ["embroidery", "designer"], m: ["raw-silk"], o: ["party-wear", "reception", "engagement"], c: "pink", shade: "Magenta", hex: "#b0206a", p: 5490, mrp: 7990, fam: "silk", pat: "Floral", border: "Embroidered border", weaving: "Hand-embroidered", emb: "Embroidery",
    fab: "Raw Silk", zari: "Zari and resham embroidery", weave: "Raw silk with embroidered border",
    about: "Magenta raw silk with a floral border embroidered in gold zari and resham thread, and scattered embroidered buttis.",
    look: "magenta raw silk saree with floral embroidered border in gold zari and pastel thread, small embroidered buttis on the body" },
  { n: "Golden Assam Muga Silk", t: ["handloom", "zari-work"], m: ["muga-silk"], o: ["wedding", "festive", "traditional"], c: "gold", shade: "Natural Muga Gold", hex: "#c8a24a", p: 21990, mrp: 29990, fam: "silk", pat: "Butta", border: "Contrast border", weaving: "Handloom", emb: "Thread work",
    fab: "Muga Silk", zari: "Woven red and gold motifs", weave: "Handloom muga silk · traditional Assamese motifs",
    about: "Muga silk is found only in Assam and has a natural golden sheen that deepens with age. Woven with red traditional motifs on the border and pallu.",
    look: "natural golden muga silk with lustrous sheen, red woven traditional Assamese motifs along the border and pallu" },
  { n: "Muga Silk with Floral Butta", t: ["handloom"], m: ["muga-silk"], o: ["festive", "traditional"], c: "gold", shade: "Muga Gold & Green", hex: "#c7a04b", p: 18990, mrp: 25990, fam: "silk", pat: "Floral", border: "Contrast border", weaving: "Handloom", emb: "Thread work",
    fab: "Muga Silk", zari: "Woven thread motifs", weave: "Handloom muga silk · floral buttas",
    about: "Golden muga silk with small woven floral buttas in green and maroon and a matching border. A lasting heirloom.",
    look: "golden muga silk with small green and maroon woven floral buttas, green and maroon woven border" },
  { n: "Ajrakh Print Modal Silk", t: ["printed"], m: ["modal-silk"], o: ["office-wear", "casual-wear", "festive"], c: "blue", shade: "Indigo & Red", hex: "#23395b", p: 2690, mrp: 3890, fam: "light", pat: "Geometric", border: "Contrast border", weaving: "Hand block printed", emb: "None",
    fab: "Modal Silk", zari: "No zari", weave: "Ajrakh block print on modal silk",
    about: "Ajrakh is a geometric block print in indigo and madder red, here on smooth modal silk that drapes softly and feels cool.",
    look: "smooth modal silk saree with ajrakh geometric block print in indigo, madder red and black, star and lattice patterns" },
  { n: "Pink Floral Print Modal Silk", t: ["digital-print", "printed"], m: ["modal-silk"], o: ["casual-wear", "office-wear", "party-wear"], c: "pink", shade: "Blush Pink", hex: "#e58fb0", p: 2290, mrp: 3290, fam: "light", pat: "Floral", border: "Thin border", weaving: "Printed", emb: "None",
    fab: "Modal Silk", zari: "No zari", weave: "Digital print on modal silk",
    about: "Watercolour florals printed on soft modal silk in blush pink. Light, easy to drape and pretty for daytime events.",
    look: "blush pink modal silk with soft watercolour floral print of roses and leaves, thin border" },
  { n: "Ivory Embroidered Net Saree", t: ["embroidery", "designer"], m: ["net"], o: ["party-wear", "reception", "engagement"], c: "white", shade: "Ivory", hex: "#f3efe6", p: 4290, mrp: 6490, fam: "light", pat: "Floral", border: "Scallop border", weaving: "Hand-embroidered", emb: "Embroidery",
    fab: "Net", zari: "Thread and sequin embroidery", weave: "Soft net · scalloped embroidered border",
    about: "Ivory net with delicate floral thread embroidery and a scalloped border. Soft and romantic for engagements and evening receptions.",
    look: "ivory soft net saree with delicate floral thread embroidery and tiny sequins, scalloped embroidered border" },
  { n: "Emerald Velvet Border Saree", t: ["embroidery", "designer"], m: ["velvet"], o: ["party-wear", "reception", "festive"], c: "green", shade: "Emerald", hex: "#0f5a3c", p: 4990, mrp: 7490, fam: "light", pat: "Solid", border: "Embroidered border", weaving: "Hand-embroidered", emb: "Embroidery",
    fab: "Velvet", zari: "Zari embroidery", weave: "Velvet with zari-embroidered border",
    about: "Plush emerald velvet with a gold zari embroidered border. Rich texture for winter weddings and evening parties.",
    look: "plush emerald green velvet saree with deep rich texture, gold zari embroidered border" },
  { n: "Wine Velvet Zari Embroidered Saree", t: ["zari-work", "embroidery", "designer"], m: ["velvet"], o: ["reception", "party-wear", "wedding"], c: "maroon", shade: "Wine", hex: "#5c1426", p: 5990, mrp: 8990, fam: "light", pat: "Floral", border: "Embroidered border", weaving: "Hand-embroidered", emb: "Embroidery",
    fab: "Velvet", zari: "Zari embroidery", weave: "Velvet with all-over zari embroidery",
    about: "Deep wine velvet with floral zari embroidery across the pallu and border. Warm and regal for winter celebrations.",
    look: "deep wine velvet saree with gold floral zari embroidery on the pallu and border" },
  { n: "Sage Linen Silver Zari Saree", t: ["handloom"], m: ["linen"], o: ["office-wear", "casual-wear", "festive"], c: "green", shade: "Sage", hex: "#a9b89a", p: 3490, mrp: 4990, fam: "light", pat: "Solid", border: "Zari border", weaving: "Handloom", emb: "Silver zari",
    fab: "Linen", zari: "Silver zari border", weave: "Handloom linen · silver zari border",
    about: "Breathable handloom linen in soft sage with a silver zari border. Crisp, cool and easy to style for work or brunch.",
    look: "soft sage green handloom linen saree with natural texture, silver zari border and silver striped pallu" },
  { n: "Blue Floral Rayon Saree", t: ["printed"], m: ["rayon"], o: ["daily-wear", "casual-wear", "office-wear"], c: "blue", shade: "Cobalt Blue", hex: "#3b6fb6", p: 899, mrp: 1499, fam: "light", pat: "Floral", border: "Thin border", weaving: "Printed", emb: "None",
    fab: "Rayon", zari: "No zari", weave: "Printed rayon",
    about: "A soft printed rayon in cobalt blue with white florals. Light and easy to wash, for everyday wear.",
    look: "cobalt blue soft rayon saree with white and yellow floral print, thin border" },
  { n: "Orange Leheriya Print Rayon", t: ["printed"], m: ["rayon"], o: ["daily-wear", "casual-wear", "festive"], c: "orange", shade: "Marigold Orange", hex: "#e2702a", p: 949, mrp: 1499, fam: "light", pat: "Stripes", border: "Lace border", weaving: "Printed", emb: "None",
    fab: "Rayon", zari: "Gota lace border", weave: "Leheriya wave print",
    about: "Rajasthani leheriya waves printed on marigold orange rayon, edged with gota lace. Cheerful and easy to wear.",
    look: "marigold orange rayon saree with diagonal leheriya wave stripes in pink and yellow, gold gota lace border" },
  { n: "Purple Digital Print Viscose Georgette", t: ["digital-print"], m: ["viscose"], o: ["party-wear", "casual-wear", "office-wear"], c: "purple", shade: "Violet", hex: "#7b4fa0", p: 1290, mrp: 1990, fam: "light", pat: "Abstract", border: "Thin border", weaving: "Printed", emb: "None",
    fab: "Viscose Georgette", zari: "No zari", weave: "Digital print",
    about: "Flowing viscose georgette with a violet abstract digital print. Light and wrinkle-friendly for travel and parties.",
    look: "flowing violet viscose georgette saree with abstract digital print in purple, pink and white" },
  { n: "Pink Floral Viscose Chinon Saree", t: ["printed"], m: ["viscose"], o: ["casual-wear", "festive", "party-wear"], c: "pink", shade: "Rose Pink", hex: "#e47a95", p: 1190, mrp: 1790, fam: "light", pat: "Floral", border: "Thin border", weaving: "Printed", emb: "None",
    fab: "Viscose Chinon", zari: "No zari", weave: "Printed chinon",
    about: "Viscose chinon has a soft sheen and fluid fall. Rose pink with a delicate floral print.",
    look: "rose pink viscose chinon saree with soft sheen and delicate floral print in white and green" },
  { n: "Beige Printed Polyester Crepe Office Saree", t: ["printed"], m: ["polyester"], o: ["office-wear", "daily-wear"], c: "beige", shade: "Beige", hex: "#c9b89a", p: 799, mrp: 1299, fam: "light", pat: "Geometric", border: "Thin border", weaving: "Printed", emb: "None",
    fab: "Polyester Crepe", zari: "No zari", weave: "Printed crepe",
    about: "Low-maintenance polyester crepe in beige with a small geometric print. Wrinkle-resistant and easy to wash for daily office wear.",
    look: "beige polyester crepe saree with small navy geometric print, thin navy border" },
  { n: "Red Floral Polyester Georgette Saree", t: ["printed"], m: ["polyester"], o: ["daily-wear", "casual-wear", "festive"], c: "red", shade: "Cherry Red", hex: "#c8394a", p: 849, mrp: 1299, fam: "light", pat: "Floral", border: "Thin border", weaving: "Printed", emb: "None",
    fab: "Polyester Georgette", zari: "No zari", weave: "Printed georgette",
    about: "Cherry red polyester georgette with a bold floral print. Lightweight, quick-drying and budget-friendly.",
    look: "cherry red polyester georgette saree with bold white and pink floral print, thin border" },
  { n: "Handspun Khadi Cotton Saree", t: ["handloom"], m: ["khadi"], o: ["office-wear", "casual-wear", "daily-wear"], c: "white", shade: "Natural White", hex: "#f2ede1", p: 2190, mrp: 3190, fam: "light", pat: "Stripes", border: "Contrast border", weaving: "Handloom", emb: "None",
    fab: "Khadi Cotton", zari: "No zari", weave: "Handspun, handwoven khadi",
    about: "Khadi is spun and woven entirely by hand. Natural white with a red and black striped border, breathable and honest.",
    look: "natural off-white handspun khadi cotton saree with visible hand-woven texture, red and black striped border" },
];
