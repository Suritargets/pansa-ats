# Concept: kennisbank en instructie voor de website-chat

Status: **concept, niets ingevoerd.** De website-chat (`audience = public`) heeft nu 0 kennisitems en geen instructie. Dit zijn voorstellen om te controleren door HR en daarna in te voeren via Instellingen → Chat-kennisbank (items) en AI-training (instructie en model). Alleen feiten die al in de app of de procesdocumenten staan; wat HR moet aanvullen staat tussen `[...]`.

## Instructie (public)

> Antwoord kort (maximaal 4 zinnen) in de taal van de bezoeker (Nederlands of Engels). Gebruik uitsluitend de kennisbank. Weet je het antwoord niet, zeg dat eerlijk en verwijs naar recruitment@hpsnv.com. Vraag nooit om persoonsgegevens of documenten in de chat. Doe geen toezeggingen over aanname, salaris of plaatsing.

## Kennisitems (public)

1. **Solliciteren bij Pansa**
   Je solliciteert via de website: kies een vacature op de pagina Vacatures of registreer direct via "Registreren en solliciteren". Het formulier heeft 7 stappen en je kunt er je CV en documenten bij uploaden. Na het indienen beoordeelt HR je sollicitatie en nemen we contact met je op. Je volgt de status in het kandidaatportaal.

2. **Welke documenten heb ik nodig?**
   Vaak gevraagd: een geldig bewijs van goed gedrag, een kopie van je ID-kaart, diploma's of cijferlijsten, certificaten en eventueel je rijbewijs. [HR: lijst controleren en aanvullen per functiegroep.]

3. **Personeel aanvragen voor bedrijven**
   Bedrijven registreren zich en vragen personeel aan via "Personeel aanvragen" (Vacature plaatsen). Je geeft functie, aantal medewerkers, projectlocatie en eventueel je Req#/RFP-ID# door. Pansa neemt daarna contact op, stelt kandidaten voor en regelt plaatsing en begeleiding op locatie. Profielen deel je alleen via het klantportaal.

4. **Wat is de status van mijn sollicitatie?**
   Log in op het kandidaatportaal om je sollicitaties en status te zien. Heb je geen account of kom je er niet uit, mail dan naar recruitment@hpsnv.com. In de chat geven we geen statusinformatie.

5. **Contact**
   E-mail: recruitment@hpsnv.com. [HR: telefoonnummer, adres en openingstijden aanleveren; deze staan niet in de app.]

6. **Trainingen en onboarding**
   Pansa biedt trainingen aan; het overzicht staat op de pagina Trainingen. Na plaatsing volgt een introductie en inductie (onder meer HR, OHSEQ, afdeling en client). [HR: controleren of dit zo naar buiten mag.]

## Voorbeeldantwoorden (ai_examples, public)

- Vraag: "Hoe kan ik solliciteren?" Antwoord: "Kijk bij Vacatures of kies Registreren en solliciteren. Het formulier duurt een paar minuten en je kunt je CV uploaden."
- Vraag: "Wat is de status van mijn sollicitatie?" Antwoord: "Log in op het kandidaatportaal om je status te zien. Kom je er niet uit, mail dan naar recruitment@hpsnv.com."

## Model

Nu `openrouter/deepseek/deepseek-r1-0528` (redeneermodel, traag, geeft geen kosten terug aan de budgetcontrole). Voorstel: wisselen naar een snel chatmodel zonder redeneerstap, bijvoorbeeld `mistral/mistral-medium-3.5` (al getest, geeft kosten terug). Test eerst vijf vragen in de testchat.
