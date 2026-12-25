// nom, portion (g), protéines, glucides, lipides, fibres pour 100 g (valeurs usuelles arrondies), type
// v végétal, g bon gras, u ultra-transformé ou sucré, n neutre
const ALIMENTS=`Œuf|60|13|1|10|0|n
Poulet, blanc cuit|130|30|0|4|0|n
Dinde|120|29|0|2|0|n
Bœuf haché 5 %|125|26|0|6|0|n
Steak de bœuf|130|27|0|9|0|n
Jambon blanc|60|20|1|4|0|n
Saucisse|100|14|2|27|0|u
Saumon|130|22|0|14|0|g
Thon en boîte|80|26|0|1|0|n
Sardines|90|24|0|12|0|g
Cabillaud|140|21|0|1|0|n
Crevettes|100|21|0|1|0|n
Tofu ferme|120|14|3|8|2|n
Tempeh|100|19|9|11|6|n
Lentilles cuites|180|9|17|0.5|8|v
Pois chiches cuits|150|8|21|3|7|v
Haricots rouges cuits|150|8|17|0.5|7|v
Houmous|50|8|13|18|6|g
Yaourt nature|125|4|5|3|0|n
Yaourt grec|150|6|4|8|0|n
Fromage blanc|150|7|4|3|0|n
Yaourt aux fruits sucré|125|3|15|3|0|u
Feta|40|14|1|23|0|n
Emmental|30|28|0|30|0|n
Mozzarella|60|18|2|18|0|n
Lait demi-écrémé|200|3.3|5|1.6|0|n
Boisson soja|200|3.5|1|2|0.5|n
Pain blanc|60|9|55|1.5|3|n
Pain complet|60|10|44|2.5|7|n
Riz blanc cuit|180|2.7|28|0.3|0.4|n
Riz complet cuit|180|2.7|24|1|2|n
Pâtes cuites|200|5|29|1|2|n
Pâtes complètes cuites|200|6|27|1|5|n
Quinoa cuit|180|4.4|21|2|3|n
Flocons d'avoine|50|13|59|7|10|n
Pomme de terre|200|2|17|0.1|2|n
Patate douce|200|1.6|18|0.1|3|v
Frites|150|3.5|35|14|3|u
Brocoli|150|2.8|4|0.4|3|v
Épinards|100|2.9|1.4|0.4|2.2|v
Haricots verts|150|2|5|0.2|3|v
Courgette|150|1.3|2.5|0.3|1|v
Carotte|100|0.8|7|0.3|2.8|v
Tomate|120|0.9|3|0.2|1.2|v
Salade verte|60|1.3|1.5|0.2|1.5|v
Poivron|120|1|5|0.3|2|v
Champignons|100|3|1|0.3|1.5|v
Chou|120|1.3|4|0.2|2.5|v
Betterave|100|1.6|8|0.2|2.5|v
Soupe de légumes|300|1|5|1.5|1.3|v
Avocat|80|2|2|15|6.5|g
Huile d'olive|10|0|0|100|0|g
Beurre|10|0.7|0.7|82|0|n
Noix|30|15|7|65|6.7|g
Amandes|30|21|9|50|12|g
Graines de chia|12|17|8|31|34|g
Banane|120|1.1|20|0.3|2.6|v
Pomme|150|0.3|12|0.2|2.4|v
Poire|150|0.4|12|0.1|3.1|v
Orange|150|0.9|9|0.1|2.2|v
Fruits rouges|120|1|7|0.4|5|v
Raisin|120|0.7|16|0.2|1|v
Chocolat noir 70 %|20|8|35|42|11|n
Chocolat au lait|25|7|56|32|2|u
Croissant|60|8|46|21|2.5|u
Biscuits|30|6|68|20|2.5|u
Gâteau|90|5|50|18|1.5|u
Céréales sucrées|40|7|80|4|5|u
Glace|80|3.5|24|11|0.5|u
Confiture|20|0.4|60|0.1|1|u
Miel|15|0.3|80|0|0|u
Chips|30|6|50|33|4.5|u
Pizza|300|11|30|9|2|u
Burger|220|13|24|13|1.5|u
Kebab|350|10|20|12|1.5|u
Sushi|200|6|27|3|1|n
Quiche|150|9|18|18|1|n
Soda|330|0|10.6|0|0|u
Jus d'orange|200|0.7|10|0.1|0.2|u
Vin|125|0|0.5|0|0|u|85
Bière|250|0.4|3|0|0|u|43
Café noir|150|0.1|0|0|0|n`.split('\n').map(l=>{const [n,g,p,c,f,fi,t,k]=l.split('|');return{n,g:+g,p:+p,c:+c,f:+f,fi:+fi,t,k:k?+k:Math.round(4*p+4*c+9*f+2*fi)}});
