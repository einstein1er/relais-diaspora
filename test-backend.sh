#!/bin/bash
BASE="http://localhost:8000/api/v1"
TS=$(date +%s)

echo "=== 1. Inscription client ==="
R1=$(curl -s -X POST $BASE/auth/register -H "Content-Type: application/json" \
  -d "{\"pseudo\":\"client$TS\",\"email\":\"client$TS@test.com\",\"phone\":\"+22177000$TS\",\"password\":\"Password123!\",\"role\":\"client\"}")
echo "$R1"
TOKEN1=$(echo "$R1" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
echo "TOKEN1=$TOKEN1"

echo "=== 2. Inscription intervenant (courier) ==="
R2=$(curl -s -X POST $BASE/auth/register -H "Content-Type: application/json" \
  -d "{\"pseudo\":\"prov$TS\",\"email\":\"prov$TS@test.com\",\"phone\":\"+22178000$TS\",\"password\":\"Password123!\",\"role\":\"provider\",\"kind\":\"courier\"}")
echo "$R2"
TOKEN2=$(echo "$R2" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
OTP=000000
echo "TOKEN2=$TOKEN2"
PROV_ID=$(echo "$R2" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
docker compose exec -T postgres psql -U relais -d relais -c "UPDATE provider_profiles SET validation_status='validated', validated_at=now() WHERE user_id=$PROV_ID;" 2>/dev/null || docker compose exec -T postgres psql -U relais -d relais -c "UPDATE providers SET validation_status='validated', validated_at=now() WHERE user_id=$PROV_ID;"
echo "PROV_ID=$PROV_ID (approuve en dev)"
OTP=000000
echo "OTP=$OTP"
echo "OTP=$OTP"

echo "=== 3. Vérification OTP intervenant ==="
curl -s -X POST $BASE/auth/otp/verify -H "Authorization: Bearer $TOKEN2" -H "Content-Type: application/json" \
  -d "{\"phone\":\"+22178000$TS\",\"code\":\"${OTP:-123456}\"}" | head -c 300
echo ""

echo "=== 4. Création demande course (client) ==="
REQ=$(curl -s -X POST $BASE/requests -H "Authorization: Bearer $TOKEN1" -H "Content-Type: application/json" \
  -d '{"type":"course","title":"Livraison colis Dakar","description":"Livrer un colis","location_text":"Dakar","budget_cap_xof":5000,"deadline_at":"'"$DEADLINE"'","items":[{"label":"Colis","quantity":1}]}')
echo "$REQ"
REQ_ID=$(echo "$REQ" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
echo "REQUEST_ID=$REQ_ID"

echo "=== 5. Offre intervenant ==="
OFFER=$(curl -s -X POST $BASE/requests/$REQ_ID/offers -H "Authorization: Bearer $TOKEN2" -H "Content-Type: application/json" \
  -d '{"price_xof":4000,"delay_hours":24,"message":"Je peux livrer"}')
echo "$OFFER"
OFFER_ID=$(echo "$OFFER" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
echo "OFFER_ID=$OFFER_ID"

echo "=== 6. Acceptation offre (client) ==="
MISSION=$(curl -s -X POST $BASE/offers/$OFFER_ID/accept -H "Authorization: Bearer $TOKEN1")
echo "$MISSION"
MISSION_ID=$(echo "$MISSION" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
echo "MISSION_ID=$MISSION_ID"

echo "=== 10. Initiation paiement (client) ==="
PAY=$(curl -s -X POST $BASE/payments -H "Authorization: Bearer $TOKEN1" -H "Content-Type: application/json" \
  -d "{\"mission_id\":$MISSION_ID,\"idempotency_key\":\"test-$TS\"}")
echo "$PAY"
PAY_ID=$(echo "$PAY" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
echo "PAYMENT_ID=$PAY_ID"

echo "=== 11. Simulateur PSP (dev) ==="
curl -s -X POST $BASE/simulator/$PAY_ID/success -H "Authorization: Bearer $TOKEN1" | head -c 300
echo ""

echo "=== 7. Étape intervenant ==="
curl -s -X POST $BASE/missions/$MISSION_ID/steps -H "Authorization: Bearer $TOKEN2" -H "Content-Type: application/json" \
  -d '{"state":"in_progress","note":"En route"}' | head -c 300
echo ""

echo "=== 8. Message client ==="
curl -s -X POST $BASE/missions/$MISSION_ID/messages -H "Authorization: Bearer $TOKEN1" -H "Content-Type: application/json" \
  -d '{"body":"Où en es-tu ?"}' | head -c 300
echo ""

echo "=== 9. Message intervenant ==="
curl -s -X POST $BASE/missions/$MISSION_ID/messages -H "Authorization: Bearer $TOKEN2" -H "Content-Type: application/json" \
  -d '{"body":"Je suis en route"}' | head -c 300
echo ""

echo "=== 12. Détail paiement ==="
curl -s $BASE/payments/$PAY_ID -H "Authorization: Bearer $TOKEN1" | head -c 300
echo ""

echo "=== 13. Détail mission ==="
curl -s $BASE/missions/$MISSION_ID -H "Authorization: Bearer $TOKEN1" | head -c 300
echo ""

echo "=== 14. BACKOFFICE ==="
ADMIN_TOKEN=$(docker compose exec -T app php artisan tinker --execute='$m=config("auth.providers.users.model"); $u=$m::where("email","admin-test@test.com")->first() ?: $m::forceCreate(["pseudo"=>"admintest","email"=>"admin-test@test.com","password"=>\Illuminate\Support\Facades\Hash::make("password123"),"role"=>"admin","status"=>"active","phone"=>"+221700000000"]); echo "TKN=".$u->createToken("t")->plainTextToken;' | grep -o 'TKN=.*' | tail -1 | sed 's/TKN=//' | tr -d '\r')
echo "ADMIN_TOKEN=$ADMIN_TOKEN"
HA="Authorization: Bearer $ADMIN_TOKEN"; HC="Authorization: Bearer $TOKEN1"; HP="Authorization: Bearer $TOKEN2"
j(){ curl -s -H "Accept: application/json" -H "Content-Type: application/json" "$@"; echo; }
echo "-- 14.1 tarifs";            j -H "$HC" $BASE/tariffs | head -c 300
echo "-- 14.2 estimation";        j -H "$HC" -X POST $BASE/rides/estimate -d '{"vehicle":"zemidjan","km":5}'
echo "-- 14.3 modif tarif (hors bornes => 422)"; j -H "$HA" -X PUT $BASE/tariffs/zemidjan -d '{"pickup":99999}' | head -c 200
echo "-- 14.4 modif tarif OK";    j -H "$HA" -X PUT $BASE/tariffs/zemidjan -d '{"pickup":350}' | head -c 200
echo "-- 14.5 historique";        j -H "$HA" $BASE/tariffs/history | head -c 200
echo "-- 14.6 commissions";       j -H "$HA" $BASE/commissions
echo "-- 14.7 abonnement";        j -H "$HP" $BASE/subscription
echo "-- 14.8 wallet intervenant"; j -H "$HP" $BASE/wallet | head -c 300
echo "-- 14.9 retrait (solde insuffisant => 422)"; j -H "$HP" -X POST $BASE/wallet/withdrawals -d '{"amount_xof":999999}' | head -c 200
echo "-- 14.10 presence";         j -H "$HP" -X PUT $BASE/providers/me/activity -d '{"activity":"available"}'
echo "-- 14.11 liste intervenants"; j -H "$HC" $BASE/providers | head -c 300
echo "-- 14.12 service sur mesure"; j -H "$HC" -X POST $BASE/custom-services -d '{"description":"Besoin dun achat special a Dakar"}'
CS_ID=$(curl -s -H "$HC" -H "Accept: application/json" $BASE/custom-services/me | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
echo "CS_ID=$CS_ID"
j -H "$HA" -X POST $BASE/custom-services/$CS_ID/messages -d '{"text":"Pouvez-vous preciser ?"}'
j -H "$HA" -X POST $BASE/custom-services/$CS_ID/decision -d '{"decision":"accepted","price_xof":7000}'
echo "-- 14.13 notifications client"; j -H "$HC" $BASE/notifications | head -c 300
j -H "$HC" -X POST $BASE/notifications/read-all
echo "-- 14.14 admin: users / finance / retraits / journal"
j -H "$HA" $BASE/admin/users | head -c 200
j -H "$HA" -X POST $BASE/admin/users -d "{\"pseudo\":\"mgr$RANDOM\",\"email\":\"mgr$RANDOM@test.com\",\"password\":\"password123\",\"role\":\"manager\"}"
j -H "$HA" $BASE/admin/finance
j -H "$HA" $BASE/admin/withdrawals | head -c 200
j -H "$HA" $BASE/activity | head -c 300
echo "-- 14.15 securite: client sur route admin => 403"; j -H "$HC" $BASE/admin/users | head -c 100
echo "-- 14.16 avis"; j -H "$HC" -X POST $BASE/missions/$MISSION_ID/review -d '{"rating":5,"comment":"Super"}'
echo "=== FIN ==="
