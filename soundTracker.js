//Initializing global vars needed for the effecets
let selectedEffectIndex = 0;
let prevSelectedEffectIndex = selectedEffectIndex;
let internalEffectData = [];

//Keywords for the search to accept in addition to number (Not implemented yet)
let searchKeywords = ["START", "Intermission 1"];

//Initializing global vars needed for the scenes
let sceneNum = 0;
let prevSceneNum = sceneNum;
let sceneNumUpperLimit;
let data, onlineData;

//Main function to generate the UI and get data
function load() {
	getOnlineData();
	//Only execute if the local data exists
	if(typeof localStorage.testData != "undefined"){
		getData();

		generateEffectInformation();
		drawEffectBox();
		updateSelectedEffect();

		drawSceneList();
		updateScene();
	}
}

setInterval(() => {
	getOnlineData();
}, 600000)

//Pulls the data from storage
function getData(){
	data = JSON.parse(localStorage.testData)
	sceneNumUpperLimit = data.scenes.length-1;
}

//Gets the data from the spreadsheet and calls checkOnlineData()
async function getOnlineData(){
	let convertOnlineData = async() => await fetch('https://script.google.com/macros/s/AKfycbyv3YOinxlnnew8pXSho_kW0tqOWARtFSGFxkXDFwbM8Gu1QjHSQCk4Ikbisth-7mglbA/exec').then(res=>res.json());
	await convertOnlineData().then(res=>{
		console.log(res);
		onlineData = res;
		checkNewData();
	});
}

//Checks if the online data is new and shows the notification if it is
function checkNewData(){
	if(typeof data != "undefined"){
		if(data.dateofLastUpdate < onlineData.dateofLastUpdate){
			document.getElementById("newDataAlert").style.display = "block";
		}
	//Automatically gets the online data if the local data does not exist
	} else{
		updateLocalData();
	}
}

//Clears the "New Information" notification
function dismissNotification(){
	document.getElementById("newDataAlert").style.display = "none";

}
//Sets the local data to the online data and re-generates the effect and scene lists
function updateLocalData(){
	localStorage.testData = JSON.stringify(onlineData);
	load();
	document.getElementById("newDataAlert").style.display = "none";
}

//Creates the reference array for the effects and generates the audio elements 
//This should probably be saved and loaded from storage instead of re-generated each time
function generateEffectInformation(){
	internalEffectData = [];
	data.effectData.forEach((items, i) => {
		if(data.effectData[i].effectName != ""){
			internalEffectData[i] = {
				"effectName": data.effectData[i].effectName,
				"audio": new Audio(data.effectData[i].effectPath)
			}
		}
	})
}

//Updates the progress bars according to the interval (Currently set for around 60 hz)
setInterval(() => {
	for(let i = 0; i < internalEffectData.length; i++) {
		updateProgress(i);
	}
}, 1);
 
//The function to play the sounds based on their index in the list of effects
function playSound(index) {
	document.getElementsByTagName("body")[0].focus();
	if(internalEffectData[index].audio.currentTime < internalEffectData[index].audio.duration && internalEffectData[index].audio.currentTime != 0) {
		internalEffectData[index].audio.pause();
		internalEffectData[index].audio.currentTime = 0;
	} else {
		internalEffectData[index].audio.play();
	}
}


function nextScene(){
	if(sceneNum < sceneNumUpperLimit){
		sceneNum++;
		updateScene();
	}
}

function prevScene(){
	if(sceneNum > 0){
		sceneNum--;
		updateScene();
	}
}


setInterval(() => {
	if(document.activeElement == document.getElementsByTagName("body")[0] && document.hasFocus()){
		document.getElementById("jumpInput").style.backgroundColor = "lightGreen";
	}else{
		document.getElementById("jumpInput").style.backgroundColor = "Red";
	}
}, 1000);



function regenProgressBars() {
  if(data){
    data.effectData.forEach((items, i) => {
     let progressBars = document.getElementsByClassName("effect" + JSON.stringify(i) + "Progress");
      //Make sure there are at least two of them (The ones in the button section don't need to be resized
      if(progressBars.length >= 2){
        progressBars[0].width = .75 * window.innerWidth; 
      }
    });
  }
}


//Makes sure progress bars don't look jumpy if the window is enlarged after generation
window.addEventListener("resize", regenProgressBars);


//Keybinds
document.addEventListener("keydown", (event) => {
	//Changing scene with left and right arrows
	if(event.keyCode == 37){
		event.preventDefault();
		if(sceneNum > 0) {
			prevScene();
		}
	}
	if(event.keyCode == 39){
		event.preventDefault();
		if(sceneNum < sceneNumUpperLimit) {
			nextScene();
		}
	}

	//Changing effect with up and down arrows
	if(event.keyCode == 38){
		event.preventDefault();
		if(selectedEffectIndex > 0){
			selectedEffectIndex --;
			updateSelectedEffect();
		}
	}
	if(event.keyCode == 40){
		event.preventDefault();
		if(selectedEffectIndex < internalEffectData.length - 1){
			selectedEffectIndex ++;
			updateSelectedEffect();
		}

	//Play trigger for effect selected
	}
	if(event.code == "Enter" && document.activeElement == document.getElementsByTagName("body")[0]){
		playSound(selectedEffectIndex);
	}

	//Play trigger for effect in scene selected
	if(event.code == "Space" && document.activeElement == document.getElementsByTagName("body")[0]){
		event.preventDefault();
		internalEffectData.forEach((items, i) => {
			if(data.scenes[sceneNum].effect == internalEffectData[i].effectName) {
				playSound(i);
			}
		});
	}
});

//Update which effect buton should be hilighted by adding/removing a class
function updateSelectedEffect(){
	document.getElementById("effect"+JSON.stringify(prevSelectedEffectIndex)+"Trigger").classList.remove("selectedEffect");
	document.getElementById("effect"+JSON.stringify(selectedEffectIndex)+"Trigger").classList.add("selectedEffect");
	prevSelectedEffectIndex = selectedEffectIndex;
}

//Checking when a scene number is submitted to jump to
//If the number is not valid, put up a warning message
document.getElementById("jumpInput").addEventListener("keydown", (event) => {
	if(event.keyCode == 13){
		let testValue = document.getElementById("jumpInput").value
		if(jumpToScene(testValue)){
			document.getElementById("jumpInputWarning").innerHTML = "";
		} else {
			document.getElementById("jumpInputWarning").innerHTML = "Not a valid scene number";
		}
	}
});

//Jumps to a specific scene based on the scene number
function jumpToScene(newNum) {
	let value = false;
	for(let i = 0; i < data.scenes.length; i++) {
		if (data.scenes[i].sceneNumber == newNum) {
			sceneNum = i;
			document.getElementById("jumpInput").value = "";
			value = true;
			updateScene();
			document.getElementById("sceneIndex"+JSON.stringify(sceneNum)).scrollIntoView();
			break;
		}
	};
	document.getElementById("jumpInputWarning").innerHTML = "Not a valid scene number";
	return value;
}

//Jups to a scene based on the index (Used for clicking on a scene)
function jumpToSceneClicked(index){
	sceneNum = index;
	document.getElementById("sceneIndex"+JSON.stringify(sceneNum)).scrollIntoView();
	updateScene();
}

//Updates the scene information box
function updateScene() {
	//Updating the scene hilight
	document.getElementById("sceneIndex"+JSON.stringify(prevSceneNum)).classList.remove("selectedScene");
	document.getElementById("sceneIndex"+JSON.stringify(sceneNum)).classList.add("selectedScene");
	document.getElementById("sceneIndex"+JSON.stringify(sceneNum)).scrollIntoView();
	prevSceneNum = sceneNum;

	//Updating the information text sections
	document.getElementById("sceneCounter").innerHTML = data.scenes[sceneNum].sceneNumber;
	document.getElementById("currentMicsNeeded").innerHTML = data.scenes[sceneNum].micsNeeded;
	document.getElementById("nextCue").innerHTML = data.scenes[sceneNum].cue;
	document.getElementById("currentEffectName").innerHTML = data.scenes[sceneNum].effect;
	document.getElementById("effectEndCue").innerHTML = data.scenes[sceneNum].effectEndCue;


	//Checking if it is on the last scene
	if(sceneNum < sceneNumUpperLimit){
		document.getElementById("nextMicsNeeded").innerHTML = data.scenes[sceneNum+1].micsNeeded;
	} else{
		document.getElementById("nextCue").innerHTML = "";	
		document.getElementById("nextMicsNeeded").innerHTML = "";
	}	
	//Checks if there is another scene with effects, and in how many scenes it is in
	for(let i = sceneNum + 1; i <= sceneNumUpperLimit; i++) {
		if(data.scenes[i].effect != "") {
			document.getElementById("nextEffectName").innerHTML = data.scenes[i].effect;
			document.getElementById("nextEffectCountdown").innerHTML = JSON.stringify(i - sceneNum);
			document.getElementById("nextEffectLabelIn").innerHTML = " in ";
			//Correcting the grammar if there is only one scene until the next effect
			if(i-sceneNum == 1){
				document.getElementById("sceneScenesChanger").innerHTML = " scene"
			} else{
				document.getElementById("sceneScenesChanger").innerHTML = " scenes"
			}
			return;
		}
	}
	//If there are no effects remaining, clear the countdown text and say there are none remaining
	document.getElementById("nextEffectName").innerHTML = "No Remaining Effects";
	document.getElementById("nextEffectCountdown").innerHTML = "";
	document.getElementById("sceneScenesChanger").innerHTML = "";
	document.getElementById("nextEffectLabelIn").innerHTML = "";
}

//Creates the list of scenes on the left half of the screen
function drawSceneList(){
	document.getElementById("infoContainer").innerHTML = "";
	let fullSceneData = document.createElement("div");
	fullSceneData.classList.add("allSceneData");
	data.scenes.forEach((items, i) => {
		//Sets up the div to hold the data for the individual scene
		let singleSceneInfo = document.createElement("div");
		singleSceneInfo.classList.add("singleSceneInfoContainer");
		singleSceneInfo.setAttribute("id","sceneIndex"+JSON.stringify(i));
		singleSceneInfo.setAttribute("onClick", "jumpToSceneClicked("+JSON.stringify(i)+")");

		//Setting up the text sections for the information about the scene

		let sceneNumberContainer = document.createElement("p");
		let sceneNumberText = document.createTextNode(data.scenes[i].sceneNumber);
		sceneNumberContainer.appendChild(sceneNumberText);
		sceneNumberContainer.classList.add("sceneDataSection");
		sceneNumberContainer.classList.add("sceneNumberText");
		singleSceneInfo.appendChild(sceneNumberContainer);

		let cueLineContainer = document.createElement("p");
		cueLineContainer.innerHTML = data.scenes[i].cue;
		cueLineContainer.classList.add("sceneDataSection");
		singleSceneInfo.appendChild(cueLineContainer);

		let sceneDescriptionContainer = document.createElement("p");
		let sceneDescriptionText = document.createTextNode(data.scenes[i].description);
		sceneDescriptionContainer.appendChild(sceneDescriptionText);
		sceneDescriptionContainer.classList.add("sceneDataSection");
		singleSceneInfo.appendChild(sceneDescriptionContainer);

		let micListContainer = document.createElement("p");
		let micListText = document.createTextNode(data.scenes[i].micsNeeded);
		micListContainer.appendChild(micListText);
		micListContainer.classList.add("sceneDataSection")
		singleSceneInfo.appendChild(micListContainer);

		let effectsInSceneContainer = document.createElement("p");
		let effectsInSceneText = document.createTextNode(data.scenes[i].effect);
		effectsInSceneContainer.appendChild(effectsInSceneText);
		effectsInSceneContainer.classList.add("sceneDataSection")
		singleSceneInfo.appendChild(effectsInSceneContainer);

		let effectEndCueContainer = document.createElement("p");
		let effectEndCueText = document.createTextNode(data.scenes[i].effectEndCue);
		effectEndCueContainer.appendChild(effectEndCueText);
		effectEndCueContainer.classList.add("sceneDataSection");
		singleSceneInfo.appendChild(effectEndCueContainer);

		//Adds a progress bar for the effect in the scene
		for(let searchIndex = 0; searchIndex < internalEffectData.length; searchIndex++){
			if(internalEffectData[searchIndex].effectName == data.scenes[i].effect) {
				let effectProgressBar = document.createElement("canvas");
				effectProgressBar.height = 1;
				effectProgressBar.width = .75 * window.innerWidth;
				effectProgressBar.classList.add("soundProgress");
				effectProgressBar.classList.add("effect"+JSON.stringify(searchIndex)+"Progress");
				singleSceneInfo.appendChild(effectProgressBar);
			}
		}
		//Puts the individual scene into the complete scene container
		fullSceneData.appendChild(singleSceneInfo);

	});
	//Puts the full scene container into the info section.
	document.getElementById("infoContainer").appendChild(fullSceneData);
}

function drawEffectBox(){
	document.getElementById("effectButtonContainer").innerHTML = "";

	//Looping through each effect
	internalEffectData.forEach((items, i) => {
		//Creating the buttons
		let singleEffectControlSet = document.createElement("div");
		singleEffectControlSet.classList.add("effectControlSet");
		let effectTriggerButton = document.createElement("button");
		let effectLabelText = document.createTextNode(internalEffectData[i].effectName);
		effectTriggerButton.appendChild(effectLabelText);
		effectTriggerButton.classList.add("effectTrigger");
		effectTriggerButton.setAttribute("onClick", "playSound("+JSON.stringify(i)+")");
		effectTriggerButton.setAttribute("id", "effect"+JSON.stringify(i)+"Trigger")
		effectTriggerButton.setAttribute("tabindex", "-1");

		//Put the progress bar into each scene info box that contains an effect
		let effectProgressBar = document.createElement("canvas");
		effectProgressBar.classList.add("soundProgress");
		effectProgressBar.classList.add("effect"+JSON.stringify(i)+"Progress");


		singleEffectControlSet.appendChild(effectTriggerButton);
		singleEffectControlSet.appendChild(effectProgressBar);
		document.getElementById("effectButtonContainer").appendChild(singleEffectControlSet)
	});
}

//Updates the progress bars for the sound effects
function updateProgress(effectIndex) {
  //Why is this check here? Specifically why is it checking if the content is a newline and a tab?
	if(document.getElementById("effectButtonContainer").innerHTML != '\n\t'){
		let c = document.getElementsByClassName("effect"+JSON.stringify(effectIndex)+"Progress");
		for(let i = 0; i < c.length; i++){
			let barHeight = c[i].height;
			let barLength = c[i].width;
			let ctx = c[i].getContext("2d");
			ctx.fillStyle = "#00FF00";
			ctx.clearRect(0, 0, barLength, barHeight);
      //Draws the progress bar as long as the current time is less than the duration
			if(internalEffectData[effectIndex].audio.currentTime < internalEffectData[effectIndex].audio.duration) {
				ctx.fillRect(0,0,playPosition(effectIndex) * barLength, barHeight);
			}	
		};
	}
}

//Returns the current position in the effect relative to total length (For creating progress bars)
function playPosition(effectIndex){
	return internalEffectData[effectIndex].audio.currentTime / internalEffectData[effectIndex].audio.duration;
}

