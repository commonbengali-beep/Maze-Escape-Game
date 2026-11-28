/* ============================================================
   PATROLS – fixed back-and-forth routes for every enemy (generated).
   Each patrol is a short straight corridor kept at least 2 cells
   away from the shortest way out, so enemies never block the route.
   Enemy k walks patrols[level][k] forward, then back, forever.
   ============================================================ */
const PATROLS = [[],[[[5,9],[5,10],[5,11]],[[9,7],[9,8],[9,9],[9,10],[9,11]]],[[[3,9],[4,9],[5,9]],[[5,19],[6,19],[7,19],[8,19],[9,19]],[[1,11],[2,11],[3,11]]],[[[7,15],[7,16],[7,17],[7,18],[7,19]],[[9,13],[9,14],[9,15]],[[9,3],[10,3],[11,3]]],[[[7,5],[7,6],[7,7],[7,8],[7,9]],[[5,13],[6,13],[7,13]],[[9,7],[9,8],[9,9]],[[10,9],[11,9],[12,9],[13,9]]]];
