/*
  SUPABASE SETUP:
  1. Create a Supabase project.
  2. Run supabase-setup.sql in Supabase SQL Editor.
  3. Copy the Project URL and anon/public key into the two values below.
  Never put a service_role key in this public website.
*/
const SUPABASE_URL = "https://puvnvcbpokslkjhfpgzv.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_R36iGUJWeCk55iMwqY_jaA_BKH6saDQ";
const STORAGE_BUCKET = "product-photos";

const hasSupabaseConfig = window.supabase &&
  SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("PASTE_") &&
  SUPABASE_ANON_KEY.length > 20 && !SUPABASE_ANON_KEY.includes("PASTE_");
const db = hasSupabaseConfig ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const form=document.getElementById("reviewForm"), stars=[...document.querySelectorAll(".star")];
const ratingInput=document.getElementById("rating"),ratingHint=document.getElementById("ratingHint");
const reviewText=document.getElementById("reviewText"),charCount=document.getElementById("charCount");
const photoInput=document.getElementById("productPhoto"),previewWrap=document.getElementById("photoPreviewWrap");
const preview=document.getElementById("photoPreview"),errorBox=document.getElementById("formError");
const submitBtn=document.getElementById("submitBtn"),reviewGrid=document.getElementById("reviewGrid");
const emptyState=document.getElementById("emptyState"),toast=document.getElementById("toast");
let selectedRating=0,previewUrl=null;

function showToast(message){toast.textContent=message;toast.classList.add("show");window.setTimeout(()=>toast.classList.remove("show"),3200)}
function setRating(value){selectedRating=value;ratingInput.value=String(value);stars.forEach((star,index)=>{star.classList.toggle("active",index<value);star.setAttribute("aria-checked",String(index+1===value))});ratingHint.textContent=["","Not great","Could be better","Lovely","Really lovely","Absolutely loved it!"][value]}
stars.forEach(star=>star.addEventListener("click",()=>setRating(Number(star.dataset.rating))));
reviewText.addEventListener("input",()=>charCount.textContent=reviewText.value.length);

photoInput.addEventListener("change",()=>{
  const file=photoInput.files[0];errorBox.textContent="";if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){photoInput.value="";errorBox.textContent="Please choose a JPG, PNG or WEBP image.";return}
  if(file.size>5*1024*1024){photoInput.value="";errorBox.textContent="That photo is over 5 MB. Please choose a smaller image.";return}
  if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(file);preview.src=previewUrl;previewWrap.hidden=false;
});
document.getElementById("removePhoto").addEventListener("click",()=>{photoInput.value="";previewWrap.hidden=true;preview.removeAttribute("src");if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null});

function escapeHTML(value){return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[char]))}
function renderReview(review){
  const card=document.createElement("article");card.className="review-card";
  const rating=Math.max(1,Math.min(5,Number(review.rating)||5)),starsText="★".repeat(rating)+"☆".repeat(5-rating);
  card.innerHTML=`<div class="card-stars" aria-label="${rating} out of 5 stars">${starsText}</div><blockquote>“${escapeHTML(review.review_text)}”</blockquote><div class="bought">✿ ${escapeHTML(review.product_name)}</div><div class="customer">${escapeHTML(review.customer_name)}</div>${review.photo_url?`<img src="${escapeHTML(review.photo_url)}" alt="Customer's ${escapeHTML(review.product_name)}" loading="lazy">`:""}`;
  return card;
}
async function loadReviews(){
  if(!db){emptyState.querySelector("h3").textContent="Customer notes will bloom here!";emptyState.querySelector("p").textContent="Connect Supabase to start collecting and displaying reviews.";return}
  // No approval filter: all submitted reviews are displayed.
  const {data,error}=await db.from("customer_reviews").select("id,customer_name,product_name,rating,review_text,photo_url,created_at").order("created_at",{ascending:false}).limit(100);
  if(error){console.error("Could not load reviews:",error.message);emptyState.querySelector("p").textContent="Reviews are temporarily unavailable. Please visit again soon.";return}
  reviewGrid.querySelectorAll(".review-card").forEach(card=>card.remove());
  emptyState.hidden=data.length>0;
  data.forEach(review=>reviewGrid.appendChild(renderReview(review)));
}
async function uploadPhoto(file){
  if(!file)return null;
  const extension=file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g,"");
  const filePath=`${Date.now()}-${crypto.randomUUID()}.${extension||"jpg"}`;
  const {error}=await db.storage.from(STORAGE_BUCKET).upload(filePath,file,{cacheControl:"3600",upsert:false,contentType:file.type});
  if(error)throw error;
  return db.storage.from(STORAGE_BUCKET).getPublicUrl(filePath).data.publicUrl;
}
form.addEventListener("submit",async event=>{
  event.preventDefault();errorBox.textContent="";
  const customerName=document.getElementById("customerName").value.trim();
  const productName=document.getElementById("productName").value.trim();
  const review=reviewText.value.trim(),photo=photoInput.files[0];
  if(!customerName||!productName||!review||!selectedRating){errorBox.textContent="Please fill in all required fields and choose a star rating.";return}
  if(review.length<5){errorBox.textContent="Please add a little more detail to your review.";return}
  if(!db){errorBox.textContent="The database isn't connected yet. Please ask The Knittery owner to finish the setup.";return}
  submitBtn.disabled=true;submitBtn.textContent="Sending your love...";
  try{
    const photoUrl=await uploadPhoto(photo);
    const {error}=await db.from("customer_reviews").insert({customer_name:customerName,product_name:productName,rating:selectedRating,review_text:review,photo_url:photoUrl});
    if(error)throw error;
    form.reset();setRating(0);ratingHint.textContent="Tap to rate";charCount.textContent="0";previewWrap.hidden=true;
    if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;
    showToast("Thank you! Your review is now on our wall. ♡");
    await loadReviews();
    document.getElementById("customer-notes").scrollIntoView({behavior:"smooth"});
  }catch(error){console.error("Review submission failed:",error);errorBox.textContent="We couldn't send your review just now. Please try again in a moment."}
  finally{submitBtn.disabled=false;submitBtn.innerHTML='Send some love <span>♡</span>'}
});
loadReviews();
