# Google Play: from a signed bundle to "in review", without a rejection

Learnt by shipping Adhkār and by one rejection. `wear-os.md` has the two causes. All of this is done only with the user's
go-ahead for that release.

## 1. Before opening the Console

- [ ] `VERSION` raised; phone code N, watch code 100000 + N; both bundles signed with the upload key; `bundletool` checks.
- [ ] Play's phone bundle has no self-updater and no `REQUEST_INSTALL_PACKAGES`.
- [ ] Description names every surface: widgets, Quick Settings tile, watch Tiles, **watch face complications**. ≤ 4000
      characters, in every language of the listing. Count with Python `len`, not by eye.
- [ ] What's new ≤ 500 characters each language.
- [ ] Pictures from this version only. Phone 2 to 8, 7-inch and 10-inch tablets, foldables, watch 4 to 8 (square), all
      PNG/JPEG under 8 MB. Version suffix in every file name (`01-today-1420.png`): the library keeps old ones.
- [ ] `store/listing.md` is the source; paste from it, never write in the Console.

## 2. In the Console (a signed-in browser the user gave you)

1. **Production → Create new release** (phone form factor): upload the phone bundle, notes in `<en-GB>…</en-GB><ar>…</ar>`,
   save. Check "Not included" lists the old code. Roll-out 100% unless told otherwise.
2. **Production, form factor "Wear OS only"**: the same with the watch bundle. A watch bundle in the phone track is refused.
3. **Grow → Store listings → Default**: text, then pictures, then **Save as draft early**; the page can hang after large
   uploads and a reload loses what was not saved.
4. Next language → its text → save.
5. Next → look at the review page → Save.
6. **Publishing overview**: read the list of changes line by line, *Submit N changes for review*, confirm, and check that it
   says "Changes in review". Nothing goes to Google before this step.
7. Look at "Releases overview": no track may still offer a rejected build.
8. **While it says "in review", send nothing else,** not even a new video link. Google counts the wait from the last change and
   may put the app at the back of the queue. Note the change and make it after approval.

Driving it by script (Angular Material): 
- keep each script under 15 s; wait with timers, not loops;
- set text by the native value setter plus `input` and `change` events;
- files uploaded while a field's library panel is open are **attached to that field**, in the order they finish. So open the
  right panel, upload, then remove and re-attach in the order you want by clicking rows, then "Attach to listing";
- find a field's button by its place under the field's heading, not by a fixed index: indexes shift.

## 3. Things only the user decides

Trader status, tax, location and health declarations, whether assets are labelled as made with AI, prices, countries.
Leave them as they are and list them in the report.

## 4. After a rejection

1. Read the mail and both PDFs. Write down: which version code, which track, which device, which screen.
2. Reproduce on that size of device. Fix the class of fault, not the one screen.
3. If the cause is the listing, the listing change must go in the **same** submission.
4. Raise the version code. Upload, make sure the rejected code is no longer in any track, submit.
5. Appeal only when nothing is wrong with the app. Do not remove a feature to pass.
