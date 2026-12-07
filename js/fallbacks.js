/* =========================================================
   ECO LÓGICA García — Fallbacks
   Datos de respaldo por si falla el fetch de data/*.json (ej. file://).

   ARCHIVO GENERADO por scripts/generar-fallbacks.js a partir de
   data/*.json. No lo edites a mano: cambia data/*.json y vuelve a
   correr "node scripts/generar-fallbacks.js". (Se desincronizó una vez
   y llegó a publicar precios hasta 14 veces menores que los reales.)
   ========================================================= */

const FALLBACK_PRICES = {
  materials: [
    {"id":"celular","name":"Lógica de celular","icon":"bi-phone","modalIcon":"📱","group":"celular","min":500,"max":10000,"unit":"/kg","note":"Clasificación general: 1ra ($10,000), 2da ($2,500) y 3ra / Tipo L ($500). Sí acepta cámaras y blindajes.","quick":true,"quickCopy":"Tarifas generales de 1ra, 2da y 3ra por kilo. Acepta placas con cámaras o blindaje.","showInSelector":true,"directContact":false},
    {"id":"sinpila","name":"Sin pila ni tapa","icon":"bi-battery","modalIcon":"🔋","group":"celular","min":250,"max":400,"unit":"/kg","note":"Celulares completos sin desmontar, sin batería: 1 a 2 cámaras ($250/kg) y 3 cámaras o más ($400/kg).","quick":true,"quickCopy":"1 a 2 cámaras ($250/kg) y 3 cámaras en adelante ($400/kg), sin pila ni tapa.","showInSelector":true,"directContact":false},
    {"id":"ram","name":"Memorias RAM","icon":"bi-memory","modalIcon":"🖬","group":"otros","min":300,"max":1000,"unit":"/kg","note":"DDR a DDR5, cualquier capacidad, funcionales o defectuosas.","quick":true,"quickCopy":"Aceptamos módulos de varias generaciones y capacidades por kilo.","showInSelector":true,"directContact":false},
    {"id":"laptop","name":"Lógica de laptop","icon":"bi-laptop","modalIcon":"💻","group":"otros","min":90,"max":150,"unit":"/kg","note":"Motherboards de laptop y netbook, sin disipador ni blindajes pesados.","quick":true,"quickCopy":"Placas de laptop y netbook sin disipador ni blindajes pesados.","showInSelector":true,"directContact":false},
    {"id":"tablet","name":"Lógica de tablet","icon":"bi-tablet-landscape","modalIcon":"📲","group":"otros","min":100,"max":150,"unit":"/kg","note":"Placas de iPad, Samsung, Lenovo y similares con chip presente.","quick":false,"quickCopy":"","showInSelector":true,"directContact":false},
    {"id":"teclado","name":"Celular de teclado","icon":"bi-keyboard","modalIcon":"⌨️","group":"celular","min":250,"max":400,"unit":"/kg","note":"Placas de teléfonos con teclado mecánico o placa grande.","quick":false,"quickCopy":"","showInSelector":true,"directContact":false}
  ],
  celularTypes: [
    {"id":"tipo1","priceId":"celular","label":"Primera (1ra)","shortLabel":"Primera (1ra)","min":10000,"max":10000,"specs":["Clasificación general: gama media a alta","Sí acepta cámaras, flex y blindajes puestos","Revisión pieza por pieza: chip completo, no dañado ni quemado","No se acepta placa cortada, agujerada ni con chip reemplazado"],"galleryCategory":"celular-tipo-1"},
    {"id":"tipo2","priceId":"celular","label":"Segunda (2da)","shortLabel":"Segunda (2da)","min":2500,"max":2500,"specs":["Clasificación general estándar completa","Sí acepta cámaras y blindajes","Chips íntegros presentes en la placa","Si no entra en Primera pasa a Segunda"],"galleryCategory":"celular-tipo-2"},
    {"id":"tipo3","priceId":"celular","label":"Tercera / Tipo L (iPhone)","shortLabel":"Tercera / Tipo L","min":500,"max":500,"specs":["Placas Tipo L y todos los modelos de iPhone en clasificación general","Sí acepta cámaras y blindajes","Revisión pieza por pieza para verificar chip íntegro"],"galleryCategory":"celular-tipo-3"},
    {"id":"tipo4","priceId":"sinpila","label":"Sin pila ni tapa","shortLabel":"Sin pila/tapa","min":250,"max":400,"specs":["Celulares completos sin desmontar, sin batería y sin tapa","1 a 2 cámaras: $250 /kg","3 cámaras o más: $400 /kg"],"galleryCategory":"sin-pila-tapa"},
    {"id":"tipo-1789065008140","priceId":"celular","label":"Teclas o 8 / 16 GB","shortLabel":"Teclas / 8 y 16 GB","min":250,"max":500,"specs":["Placas de 8 y 16 GB, touch antiguo o teclado mecánico","Chip presente y sin daño físico ni quemaduras"],"galleryCategory":"teclas-o-grande"}
  ],
  otherMaterials: [
    {"id":"laptop","priceId":"laptop","eyebrow":"Lógica de laptop","title":"Motherboards y placas de laptop","specs":["Placas madre de laptops y netbooks sin disipador ni blindajes pesados","Cualquier marca (Dell, HP, Lenovo, etc.)","Con o sin procesador integrado"],"galleryCategory":"laptop"},
    {"id":"ram","priceId":"ram","eyebrow":"Memorias RAM","title":"Módulos de memoria RAM, de DDR a DDR5","specs":["Memorias RAM de cualquier generación (DDR a DDR5)","Funcionales o defectuosas aceptadas","Pago directo por kilo en báscula a la vista"],"galleryCategory":"ram"},
    {"id":"teclado","priceId":"teclado","eyebrow":"Teléfonos con teclado","title":"Lógicas de teléfonos con teclado mecánico","specs":["Placas de teléfonos antiguos con teclado o completas","Sin pila y sin tapa si vienen armados"],"galleryCategory":"teclas-o-grande"},
    {"id":"tablet","priceId":"tablet","eyebrow":"Placas de tablet","title":"Motherboards y lógicas de tablets","specs":["Placas de iPad, Samsung, Lenovo y similares","Chip presente, sin daño ni placas cortadas"],"galleryCategory":""},
    {"id":"sinpila","priceId":"sinpila","eyebrow":"Celular completo","title":"Equipos completos sin pila ni tapa","specs":["1 a 2 cámaras: $250 /kg","3 cámaras o más: $400 /kg","Retirar batería antes de entregar"],"galleryCategory":"sin-pila-tapa"}
  ],
  gbRates: [
    {"id":"512gb","capacity":"512 GB","label":"Lógica limpia 512 GB","badge":"Máximo rango","priceNote":"Precio del día con encargado o local","note":"Entrega separada por capacidad y 100% limpia (sin cámaras, sin flex, sin blindajes). Revisión chip por chip."},
    {"id":"256gb","capacity":"256 GB","label":"Lógica limpia 256 GB","badge":"Nueva clasificación","priceNote":"Precio del día con encargado o local","note":"Placa 100% limpia sin cámaras ni blindajes. Tarifa diaria fijada por cada local o encargado."},
    {"id":"128gb","capacity":"128 GB","label":"Lógica limpia 128 GB","badge":"Nueva clasificación","priceNote":"Precio del día con encargado o local","note":"Separada por capacidad, limpia y verificada chip por chip (sin daños ni manipulaciones)."},
    {"id":"64gb","capacity":"64 GB","label":"Lógica limpia 64 GB","badge":"Nueva clasificación","priceNote":"Precio del día con encargado o local","note":"Separada y limpia sin blindajes ni flex. Consulta la tarifa vigente con el encargado de tu zona."},
    {"id":"32gb","capacity":"32 GB","label":"Lógica limpia 32 GB","badge":"Nueva clasificación","priceNote":"Precio del día con encargado o local","note":"Placa limpia y clasificada sin cámaras ni blindajes. Sujeta a revisión en mostrador."},
    {"id":"16gb-8gb","capacity":"16 y 8 GB","label":"Lógica limpia 16 y 8 GB","badge":"Incluye Tipo L / iPhone","priceNote":"Precio del día con encargado o local","note":"Clasificada y limpia por capacidad. Si llega mezclada o sucia pasa a clasificación general."}
  ]
};

const FALLBACK_GALLERY = {
  categories: [
    {"id":"celular-tipo-1","label":"Celular Tipo 1 (Primera)","folder":"Galeria/Celular Tipo 1","images":[{"src":"Galeria/Celular Tipo 1/logica_celular12.webp","alt":"Lógica de celular Tipo 1"}]},
    {"id":"celular-tipo-2","label":"Celular Tipo 2 (Segunda)","folder":"Galeria/Celular Tipo 2","images":[{"src":"Galeria/Celular Tipo 2/4-1789078963111-acef.webp","alt":"Celular Tipo 2 (Segunda)"}]},
    {"id":"celular-tipo-3","label":"Celular Tipo 3 (Tercera)","folder":"Galeria/Celular y Tablet Tipo 3","images":[{"src":"Galeria/Celular y Tablet Tipo 3/3-1789094982893-f657.webp","alt":"Celular Tipo 3 (Tercera)"}]},
    {"id":"sin-pila-tapa","label":"Sin pila ni tapa","folder":"Galeria/Sin Pila y Tapa Tipo 4","images":[{"src":"Galeria/Sin Pila y Tapa Tipo 4/sin_pila_y_tapa.webp","alt":"Celular sin pila ni tapa"}]},
    {"id":"laptop","label":"Laptop","folder":"Galeria/Laptop","images":[{"src":"Galeria/Laptop/Laptop.webp","alt":"Lógica de laptop"}]},
    {"id":"ram","label":"RAM","folder":"Galeria/RAM","images":[{"src":"Galeria/RAM/RAM.webp","alt":"Módulos de memoria RAM"}]},
    {"id":"operacion","label":"Galería general","folder":"Galeria","images":[{"src":"Galeria/logica_celular.webp","alt":"Lógicas de celular para reciclaje"}]},
    {"id":"teclas-o-grande","label":"Teclas o Grande","folder":"Galeria/teclas-o-grande","images":[{"src":"Galeria/teclas-o-grande/6-1789096119666-6c5e.webp","alt":"Teclas o Grande"}]}
  ]
};

// Las preguntas frecuentes viven en data/faq.json.
const FAQ_DATA = [
    {"q":"¿Por qué el precio es más bajo que una pieza funcional?","a":"El material se compra para destrucción y desguace, no para reventa como refacción. El valor está en los metales y componentes que se recuperan, por eso el precio va por kilo y no por pieza."},
    {"q":"¿El sitio guarda mis datos?","a":"No. Esta página solo informa precios, tipos de material y contactos. No hay formularios ni registros: toda la atención es por WhatsApp o directamente en sucursal."},
    {"q":"¿Cómo sé en qué tipo entra mi lógica?","a":"Revisa la sección de tipos: el Tipo 1 requiere chip presente, sin flex, tiras ni cámaras. Si no cumple, pasa a Tipo 2, y si tampoco, a Tipo 3 (placas tipo L). Las placas de teléfonos de teclas o de placa completa van en «Teclas o Grande», y las de tablet tienen su propio precio en la lista. Si tienes duda, manda fotos al WhatsApp de tu plaza."},
    {"q":"Estoy en un estado sin cobertura activa, ¿me pueden comprar?","a":"Sí. En cualquier estado de la República consideramos la recolección si el lote es de 10 kg o más. En Puebla además hacemos recolección a domicilio sin ese mínimo."},
    {"q":"¿El precio que aparece en el sitio es final?","a":"No. Son rangos referenciales. El precio se confirma después de revisar el lote, según el tipo de material, los kilos y el estado físico."},
    {"q":"¿Cómo se hace el pago?","a":"Pagamos al momento de recibir tu material, en efectivo o por transferencia SPEI. La forma de entrega o envío se acuerda antes de cerrar el trato: nunca movemos material sin que las condiciones estén acordadas."}
];

const FALLBACK_BRANCHES = {
  branches: [
    {"id":"puebla-domicilio","kind":"directo","estado":"puebla","nombre":"Karla G.","cobertura":"En todo el estado de Puebla","ubicacion":"","direccion":"Recolección y compra directa a domicilio en todo Puebla","local":"","whatsapp":"522227548704","grupoUrl":"https://chat.whatsapp.com/Bd9NvuDYmgM709AcZs6pRH","primary":true,"activo":true},
    {"id":"cdmx-local-218","kind":"sucursal","estado":"cdmx","nombre":"Adán G.","encargadoNombre":"Adán G.","encargadoWhatsapp":"522214102306","empleadoNombre":"","empleadoWhatsapp":"","cobertura":"Centro Histórico y Zona Metropolitana","ubicacion":"Plaza de la Tecnología · Eje Central #38","direccion":"Eje Central Lázaro Cárdenas #38, Centro Histórico, Cuauhtémoc, C.P. 06000, CDMX","local":"Local 218","plazaFoto":"icons/plazas/plaza-cdmx-eje38.jpg","googleMapsUrl":"https://www.google.com/maps/search/?api=1&query=Plaza+de+la+Tecnologia+Eje+Central+38+CDMX","whatsapp":"522214102306","grupoUrl":"https://chat.whatsapp.com/Ksv3q1YxYyT0eUcjSostMQ","primary":false,"activo":true},
    {"id":"cdmx","kind":"directo","estado":"cdmx","nombre":"Adán G.","cobertura":"En toda la CDMX y área metropolitana","ubicacion":"","direccion":"Atención y recolección directa en CDMX y alrededores","local":"","whatsapp":"522214102306","grupoUrl":"https://chat.whatsapp.com/Ksv3q1YxYyT0eUcjSostMQ","primary":false,"activo":true},
    {"id":"aguascalientes","kind":"sucursal","estado":"aguascalientes","nombre":"Mari G.","encargadoNombre":"Mari G.","encargadoWhatsapp":"522213815164","empleadoNombre":"","empleadoWhatsapp":"","cobertura":"Zona Centro y estado de Aguascalientes","ubicacion":"Plaza de la Tecnología, Aguascalientes","direccion":"Andador Gral. Ignacio Allende #106 Ote., Zona Centro, C.P. 20000, Aguascalientes, Ags.","local":"Local 83","plazaFoto":"icons/plazas/plaza-aguascalientes.jpg","googleMapsUrl":"https://www.google.com/maps/search/?api=1&query=Plaza+de+la+Tecnologia+Aguascalientes+Allende+106","whatsapp":"522213815164","grupoUrl":"https://chat.whatsapp.com/HNpmj48nMbkLnoQzo0cWMQ","primary":false,"activo":true},
    {"id":"acapulco","kind":"sucursal","estado":"guerrero","nombre":"José Santos G.","encargadoNombre":"José Santos G.","encargadoWhatsapp":"522215855199","empleadoNombre":"","empleadoWhatsapp":"","cobertura":"Zona Centro y Acapulco de Juárez","ubicacion":"Plaza de la Tecnología, Acapulco","direccion":"Av. Cuauhtémoc #502 esq. Calle Humboldt, Col. Centro, C.P. 39300, Acapulco de Juárez, Gro.","local":"Local 144","plazaFoto":"icons/plazas/plaza-acapulco.jpg","googleMapsUrl":"https://www.google.com/maps/search/?api=1&query=Plaza+de+la+Tecnologia+Acapulco+Av+Cuauhtemoc+502","whatsapp":"522215855199","grupoUrl":"https://chat.whatsapp.com/IwcerzNiBqyL0Zc21Xukw4","primary":false,"activo":true},
    {"id":"chilpancingo","kind":"directo","estado":"guerrero","nombre":"José Santos G.","cobertura":"Chilpancingo, Zumpango del Río, Tixtla y alrededores","ubicacion":"","local":"","whatsapp":"522215855199","grupoUrl":"https://chat.whatsapp.com/KAgXSrea19jC8tzUM375Mz","primary":false,"activo":true},
    {"id":"coatzacoalcos","kind":"directo","estado":"veracruz","nombre":"Adán G.","cobertura":"Coatzacoalcos y alrededores","ubicacion":"","local":"","whatsapp":"522214102306","grupoUrl":"https://chat.whatsapp.com/FYfvNUEP2BeFaWtFCkJfun","primary":false,"activo":true},
    {"id":"guanajuato","kind":"directo","estado":"guanajuato","nombre":"Luis G.","cobertura":"Guanajuato y alrededores","ubicacion":"","local":"","whatsapp":"522222932290","grupoUrl":"https://chat.whatsapp.com/BfaYmaMSoqlHNBgINDIUL9","primary":false,"activo":true},
    {"id":"mexico","kind":"directo","estado":"mexico","nombre":"Armando","cobertura":"Toluca y municipios del Estado de México","ubicacion":"","local":"","whatsapp":"522221828545","grupoUrl":"https://chat.whatsapp.com/D1ujCUyq1TzCfALXtgVsb5","primary":false,"activo":true},
    {"id":"tlaxcala","kind":"directo","estado":"tlaxcala","nombre":"Karla G.","cobertura":"Tlaxcala Centro, Apizaco, Chiautempan y alrededores","ubicacion":"","local":"","whatsapp":"522227548704","grupoUrl":"https://chat.whatsapp.com/E4XhZydgkpcK9Dm8USfWcb","primary":false,"activo":true}
  ]
};

const FALLBACK_TEAM = {
  members: [
    {"id":"dev","role":"CEO","name":"Karla García","photo":"icons/equipo/dev-1789016156434.jpg","whatsapp":"522227548704","email":"","social":[{"network":"facebook","url":"https://www.facebook.com/karla.garcialima"}]},
    {"id":"ceo","role":"Programador","name":"Adán García","photo":"icons/equipo/ceo-1789015870434.jpg","whatsapp":"522214102306","email":"adan_rostro_@hotmail.com","social":[{"network":"facebook","url":"https://www.facebook.com/adan.garcia.79656/"}]}
  ]
};

const FALLBACK_COVERAGE = {"activeStateIds":["puebla","cdmx","mexico","veracruz","hidalgo","tlaxcala","aguascalientes","guanajuato","tamaulipas","guerrero"]};

const FALLBACK_SOCIAL = {
  links: [
    {"id":"facebook","network":"facebook","label":"Facebook","url":"https://www.facebook.com/profile.php?id=100063747836703"},
    {"id":"whatsapp-comunidad","network":"whatsapp","label":"Comunidad Oficial de WhatsApp","url":"https://chat.whatsapp.com/FqxcY8FG4lCIPCalAgIXZZ"}
  ]
};
