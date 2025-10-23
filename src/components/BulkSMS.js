import React, {useState,useEffect,useContext} from "react"
import { Col, Row, Button, InputGroup, Form, FormControl, ListGroup, Container, Alert, Modal, Spinner } from 'react-bootstrap';
import Settingsicon from '@material-ui/icons/Settings';
import {ZOHO} from '../App';
import axios from 'axios';

import {Module,id,selectedid} from '../App';

const BulkSMS = ({selectid}) => {
  const usecontext = useContext();
    //selected id
    const [entityid, setEntityid] = useState(id);
    //phonenumbers
    const [phonenumber,setPhonenumber] = useState([]);
    //leads & contacts id
    const [validentityid,setValidEntityid] = useState([]);
    //spinner loader
    const [loader, setLoader] = useState(false);
    //templete sms module data
    const [smstemplate,setSmstemplate] = useState();
    //sms template message
    const [templatemessage,setTemplatemessage] = useState("");
    //sms template message id
    const [templatemessageid,setTemplatemessageId] = useState("");
    //show sms sid
    const [sid,setSID] = useState(false);
    //message sid from twilio response
    const [msgSid,setMsgSid] = useState([])
    //insert sms-activity record id 
    const [smsactivityid,setSMSactivityid] = useState([]);

    //twilio phone number
    const [twilionumber,setTwilionumber] = useState();
    //twilio SID
    const [twilioSID,setTwilioSID] = useState();
    //twilio auth token
    const [twilioauthtoken,setTwilioauthtoken] = useState();

    //leads sms no filed api name
    const [smsnumberapiname,setSmsnumberapiname] = useState(
      {
        LeadsApiName:"",
        ContactsApiName:"",
        DealsApiName:""
      }
    );

    //modal state start
    const [show, setShow] = useState(false);
    const handleClose = () => {
        setShow(false);
        window.location.reload(false);
    }
    const handleShow = () => setShow(true);
    //modal state end

    //update org variable start
    const UpdateOrgVariable = () => {
        var update_twilio_number = { "apiname": "twiliosms16__Twilio_Number", "value": twilionumber};
        var update_twilio_sid = { "apiname": "twiliosms16__Twilio_SID", "value": twilioSID};
        var update_twilio_authtoken = { "apiname": "twiliosms16__Twilio_AuthToken", "value": twilioauthtoken};
        var Leads_Api_Name = {"apiname": "twiliosms16__leads_sms_field_api_name", "value":smsnumberapiname.LeadsApiName}
        var Contacts_Api_Name = {"apiname": "twiliosms16__contacts_sms_field_api_name", "value":smsnumberapiname.ContactsApiName}
        var Deals_Api_Name = {"apiname": "twiliosms16__deals_sms_field_api_name", "value":smsnumberapiname.DealsApiName}

        console.log(smsnumberapiname.LeadsApiName)

        ZOHO.CRM.CONNECTOR.invokeAPI("crm.set", update_twilio_number)
        .then(function(data){
        console.log(data);
        console.log("twilio number successfully updated");
        }).then(function(obj){
        ZOHO.CRM.CONNECTOR.invokeAPI("crm.set", update_twilio_sid)
        .then(function(data){
            console.log(data);
            console.log("twilio number successfully updated");
        })
        }).then(function(obj){
        ZOHO.CRM.CONNECTOR.invokeAPI("crm.set", update_twilio_authtoken)
            .then(function(data){
            console.log(data);
            console.log("twilio number successfully updated");
            })
        }).then(function(obj){
          ZOHO.CRM.CONNECTOR.invokeAPI("crm.set", Leads_Api_Name)
          .then(function(data){
            console.log(data);
            console.log("leads_sms_field_api_name successfully updated");
          })
        }).then(function(obj){
          ZOHO.CRM.CONNECTOR.invokeAPI("crm.set", Contacts_Api_Name)
          .then(function(data){
            console.log(data);
            console.log("contacts_sms_field_api_name successfully updated");
          })
        }).finally(function(obj){
          ZOHO.CRM.CONNECTOR.invokeAPI("crm.set", Deals_Api_Name)
            .then(function(data){
            console.log(data);
            console.log("deals_sms_field_api_name successfully updated");
            setShow(false);
            window.location.reload(false);
            })
        })
        
    }


    //default message
    const default_message="Message";

    const sendhandler = async () => {
        setLoader(true);
        //console.log(entityid);

        //console.log(phonenumber);
        console.log(templatemessage);

        //loop start
        for(let r=0; r<phonenumber.length; r++){ 
        //console.log("loop ",[r]);
        var number = phonenumber[r];
        axios.post("https://bulksmszoho.herokuapp.com/twilioconfiq",{number,twilionumber,twilioSID,twilioauthtoken,templatemessage}).then(function(obj){
        // console.log("Message sent successfully.",obj);
        // console.log(obj.data.status);
        // console.log("Message SID: ",obj.data.messagesid)
        // console.log("SMS Number: ",obj.data.number);
        setMsgSid(preData => [...preData, {"SMSNO":obj.data.number, "SMSsid":obj.data.messagesid}]);
        if(obj.data.status === "Success"){
            setLoader(true);
            if(Module === "Leads"){
            var RecordData = {
                "Lead": validentityid[r], 
                "Message": templatemessage, 
                "SMS_Template": templatemessageid,
                "Status": "BULK",
                "Notification": obj.data.messagesid,
                "Mobile": obj.data.number
            }
            ZOHO.CRM.API.insertRecord({
                Entity:"SMS_Activities",
                APIData:RecordData
            })
            .then(function(data){
                // console.log(data);
                // console.log(data.data[0].details.id);
                setSMSactivityid(preData => [...preData, data.data[0].details.id]);
                //console.log("Record inserted successfully in - sms activite")
                setLoader(false);
            });
            }else if(Module === "Contacts" || Module === "Deals"){
            var RecordData = {
                "Lead": validentityid[r], 
                "Message": templatemessage, 
                "SMS_Template": templatemessageid,
                "Status": "BULK",
                "Notification": obj.data.messagesid,
                "Mobile": obj.data.number
            }
            ZOHO.CRM.API.insertRecord({
                Entity:"SMS_Activities",
                APIData:RecordData
            })
            .then(function(data){
                // console.log(data);
                // console.log(data.data[0].details.id);
                setSMSactivityid(preData => [...preData, data.data[0].details.id]);
                //console.log("Record inserted successfully in - sms activite")
                setLoader(false);
            });
            }
            //console.log("update in sms activity");
            setSID(true);
            //setAlertMessage("Success");
            document.getElementById("showalrtmsg").innerHTML="Success"; 
        }
        }).catch((error)=>{
        console.log(error)
        setSID(true);
        setSMSactivityid(preData => [...preData, "Something wrong... Send SMS failed"]);
        document.getElementById("showalrtmsg").innerHTML="Failed";
        setLoader(false);
        //setAlertMessage("Failed");  
        });

        } 
        //loop end


        
    }

    const SelectHandler = (e) => {
        const SelectMSG = e.target.selectedOptions[0].getAttribute("setdata");
        const SelectMSGid = e.target.selectedOptions[0].getAttribute("templateid");
        setTemplatemessage(SelectMSG);
        setTemplatemessageId(SelectMSGid);
    }

    const GetOrgVariable = () =>{
      var apiList  = {
        apiKeys:
        [
          "twiliosms16__Twilio_Number",
          "twiliosms16__Twilio_SID",
          "twiliosms16__Twilio_AuthToken",
          "twiliosms16__leads_sms_field_api_name",
          "twiliosms16__deals_sms_field_api_name",
          "twiliosms16__contacts_sms_field_api_name",
        ]
      };

      ZOHO.CRM.API.getOrgVariable(apiList)
      .then(function(data){
        //console.log(data);
        //console.log(data.Success.Content.Twilio_Number.value);
        setTwilionumber(data.Success.Content.twiliosms16__Twilio_Number.value)
        //console.log(data.Success.Content.Twilio_SID.value);
        setTwilioSID(data.Success.Content.twiliosms16__Twilio_SID.value)
        //console.log(data.Success.Content.Twilio_Authtoken.value);
        setTwilioauthtoken(data.Success.Content.twiliosms16__Twilio_AuthToken.value);
        setSmsnumberapiname((olddata)=>(
          {
            ...olddata,
            LeadsApiName:data.Success.Content.twiliosms16__leads_sms_field_api_name.value,
            ContactsApiName:data.Success.Content.twiliosms16__contacts_sms_field_api_name.value,
            DealsApiName:data.Success.Content.twiliosms16__deals_sms_field_api_name.value
          }
        ))
      })
    }

  /*
    const ModuleHandler = () => {
      //IF ELSE CONDITION
        if(entityname === "Leads" || entityname ==="Contacts"){

          for (let i = 0; i < id.length; i++) {
            ZOHO.CRM.API.getRecord({
              Entity: entityname,
              RecordID: id[i]
            })
              .then(function (data) {
                //console.log(data);
                //setEntityid(oldArray => [...oldArray, data]);
                if(data.data[0].SMS_No !== null && data.data[0].SMS_No !== '' && data.data[0].SMS_No !== undefined){
                  setEntityid(oldArray => [...oldArray, {"FirstName":data.data[0].First_Name, "LastName":data.data[0].Last_Name, "PhoneNumber":data.data[0].SMS_No}])
                  if(data.data[0].SMS_No.includes("+") === true ){
                    setPhonenumber(phones => [...phones, data.data[0].SMS_No]);
                    setValidEntityid(moduleid => [...moduleid, data.data[0].id]);
                    //setPhonenumber(phones => ([...phones, {"Phone":data.data[0].SMS_No,"Id":data.data[0].id}]))
                    //console.log("Leads & contact data: ", data);
                  }else if(data.data[0].SMS_No.includes("+") === false){
                    setPhonenumber(phones => [...phones, "+"+data.data[0].SMS_No]);
                    setValidEntityid(moduleid => [...moduleid, data.data[0].id]);
                    //setPhonenumber(phones => ([...phones, {"Phone":data.data[0].SMS_No,"Id":data.data[0].id}]))
                    //console.log("Leads & contact data: ", data);
                  }
                  // setPhonenumber(phones => [...phones, data.data[0].SMS_No]);
                  // setValidEntityid(moduleid => [...moduleid, data.data[0].id]);
                  // //setPhonenumber(phones => ([...phones, {"Phone":data.data[0].SMS_No,"Id":data.data[0].id}]))
                  // console.log("Leads & contact data: ", data);
                }
                
              });
  
          }

        }else if(data.Entity === "Deals"){
          console.log("this is deals module");
          for (let k = 0; k<data.EntityId.length; k++){
            ZOHO.CRM.API.getRecord({
              Entity: data.Entity,
              RecordID: data.EntityId[k]
            }).then(function(data){
              //console.log(data.data[0].Contact_Name.id);
              ZOHO.CRM.API.getRecord({
                Entity: "Contacts",
                RecordID: data.data[0].Contact_Name.id
              }).then(function(data){
                //console.log(data.data[0].Mobile);
                setEntityid(oldArray => [...oldArray, data]);
                if(data.data[0].SMS_No !== null && data.data[0].SMS_No !== '' && data.data[0].SMS_No !== undefined){
                  setEntityid(oldArray => [...oldArray, {"FirstName":data.data[0].First_Name, "LastName":data.data[0].Last_Name, "PhoneNumber":data.data[0].SMS_No}])
                  if(data.data[0].SMS_No.includes("+") === true ){
                    setPhonenumber(phones => [...phones, data.data[0].SMS_No]);
                    setValidEntityid(moduleid => [...moduleid, data.data[0].id]);
                    //setPhonenumber(phones => ([...phones, {"Phone":data.data[0].SMS_No,"Id":data.data[0].id}]))
                    //console.log("Leads & contact data: ", data);
                  }else if(data.data[0].SMS_No.includes("+") === false){
                    setPhonenumber(phones => [...phones, "+"+data.data[0].SMS_No]);
                    setValidEntityid(moduleid => [...moduleid, data.data[0].id]);
                    //setPhonenumber(phones => ([...phones, {"Phone":data.data[0].SMS_No,"Id":data.data[0].id}]))
                    //console.log("Leads & contact data: ", data);
                  }
                  // setPhonenumber(phones => [...phones, data.data[0].SMS_No])
                  // setValidEntityid(moduleid => [...moduleid, data.data[0].id]);
                  // console.log("Deals data: ",data);
                }

              })

            })
          }
        }
        
        // for(let j=0; j<entityid.length;j++){
        //   if(entityid[j].data[0].Phone !== null && entityid[j].data[0].Phone !== '' && entityid[j].data[0].Phone !== undefined){
        //     console.log(entityid[j].data[0].Phone);
        //     setPhonenumber(oldArray => [...oldArray, entityid[j].data[0].Phone]);
        //   }
        // }
        //console.log("entity id stored successfully");
      
      //get template module fields
      

    } */

    

    const BulkNumberHandler = () => {
      console.log("apiname from state:",smsnumberapiname);
      //IF ELSE CONDITION
      if(Module === "Leads"){
        ZOHO.CRM.META.getFields({
          "Entity":Module
        }).then(function(data){
          console.log(data.fields.length);
          console.log(data.fields[0].api_name);
          for(let i=0; i<data.fields.length; i++){
            if(data.fields[i].api_name === smsnumberapiname.LeadsApiName){
              console.log("api matched..");
              for (let j = 0; j < id.length; j++) {
                ZOHO.CRM.API.getRecord({
                  Entity: Module,
                  RecordID: id[j]
                }).then(function(data){
                  const apiname = smsnumberapiname.LeadsApiName;
                  console.log("Mobile number: ",data.data[0][apiname]);
                  if(data.data[0][apiname] !== null && data.data[0][apiname] !== '' && data.data[0][apiname] !== undefined){

                    setEntityid(oldArray => [...oldArray, {"FirstName":data.data[0].First_Name, "LastName":data.data[0].Last_Name, "PhoneNumber":data.data[0][apiname]}])
                    if(data.data[0][apiname].includes("+") === true ){
                    setPhonenumber(phones => [...phones, data.data[0][apiname]]);
                    setValidEntityid(moduleid => [...moduleid, data.data[0].id]);
                    }else if(data.data[0].SMS_No.includes("+") === false){
                    setPhonenumber(phones => [...phones, "+"+data.data[0][apiname]]);
                    setValidEntityid(moduleid => [...moduleid, data.data[0].id]);
                    }
            
                  }
                  
                  
                })
              }
              break;
            }else{
              console.log("Not matched with api name");
            }
          }
        });
      }
      // if(entityname === "Leads" || entityname ==="Contacts"){

      //   for (let i = 0; i < id.length; i++) {
      //     ZOHO.CRM.API.getRecord({
      //       Entity: entityname,
      //       RecordID: id[i]
      //     })
      //       .then(function (data) {
      //         if(data.data[0].smsnumberapiname.LeadsApiName !== null && data.data[0].SMS_No !== '' && data.data[0].SMS_No !== undefined){
      //           setEntityid(oldArray => [...oldArray, {"FirstName":data.data[0].First_Name, "LastName":data.data[0].Last_Name, "PhoneNumber":data.data[0].SMS_No}])
      //           if(data.data[0].SMS_No.includes("+") === true ){
      //             setPhonenumber(phones => [...phones, data.data[0].SMS_No]);
      //             setValidEntityid(moduleid => [...moduleid, data.data[0].id]);
      //             //setPhonenumber(phones => ([...phones, {"Phone":data.data[0].SMS_No,"Id":data.data[0].id}]))
      //             //console.log("Leads & contact data: ", data);
      //           }else if(data.data[0].SMS_No.includes("+") === false){
      //             setPhonenumber(phones => [...phones, "+"+data.data[0].SMS_No]);
      //             setValidEntityid(moduleid => [...moduleid, data.data[0].id]);
      //             //setPhonenumber(phones => ([...phones, {"Phone":data.data[0].SMS_No,"Id":data.data[0].id}]))
      //             //console.log("Leads & contact data: ", data);
      //           }
      //           // setPhonenumber(phones => [...phones, data.data[0].SMS_No]);
      //           // setValidEntityid(moduleid => [...moduleid, data.data[0].id]);
      //           // //setPhonenumber(phones => ([...phones, {"Phone":data.data[0].SMS_No,"Id":data.data[0].id}]))
      //           // console.log("Leads & contact data: ", data);
      //         }
              
      //       });

      //   }

      // }

    }

    const TwilioTemplate = () => {
      ZOHO.CRM.API.getAllRecords({
        "Entity":"twiliosms16__Twilio_Template"
      })
      .then(function(data){
        //console.log(data);
        setSmstemplate(data.data);
      });
    }
    
    useEffect(()=>{
      console.log(selectedid);
      console.log("from props: ",selectid);
      console.log("from context", usecontext);
      GetOrgVariable();
      TwilioTemplate();
      BulkNumberHandler();
    },[]);

 

    return(
        <Container fluid style={{textAlign:"center"}}>
      <Row style={{marginTop:"2px"}}>
       <Col>
        </Col>
        <Col>
          <h1 style={{fontSize:"20px"}}>Bulk SMS with twilio</h1>
        </Col>
        <Col style={{textAlign:"left"}}>
        <Button variant="primary" style={{fontSize:"8px",borderRadius:"10px"}} onClick={handleShow}><Settingsicon/></Button>
        </Col>
      </Row>

      <Modal show={show} onHide={handleClose}>
        <Modal.Header closeButton>
          <Modal.Title>Update your Twilio Info</Modal.Title>
        </Modal.Header>
        <Modal.Body>
        
          <InputGroup className="mb-3">
          <InputGroup.Text id="inputGroup-sizing-default">From (Twilio Number)</InputGroup.Text>
          <FormControl
          aria-label="From"
          aria-describedby="inputGroup-sizing-default"
          value={twilionumber}
          onChange={(e)=>setTwilionumber(e.target.value)}
          />
          </InputGroup>

          <InputGroup className="mb-3">
          <InputGroup.Text id="inputGroup-sizing-default">Twilio SID</InputGroup.Text>
          <FormControl
          aria-label="From"
          aria-describedby="inputGroup-sizing-default"
          value={twilioSID}
          onChange={(e)=>setTwilioSID(e.target.value)}
          />
          </InputGroup>

          <InputGroup className="mb-3">
          <InputGroup.Text id="inputGroup-sizing-default">Twilio AuthToken</InputGroup.Text>
          <FormControl
          aria-label="From"
          aria-describedby="inputGroup-sizing-default"
          value={twilioauthtoken}
          onChange={(e)=>setTwilioauthtoken(e.target.value)}
          />
          </InputGroup>

          {Module === "Leads" &&(
            <InputGroup className="mb-3">
            <InputGroup.Text id="inputGroup-sizing-default">Leads Api Name (SMS Number Field)</InputGroup.Text>
            <FormControl
            aria-label="From"
            aria-describedby="inputGroup-sizing-default"
            value={smsnumberapiname.LeadsApiName}
            onChange={(e)=>setSmsnumberapiname((olddata)=>({...olddata,LeadsApiName:e.target.value}))}
            />
            </InputGroup>
          )}

          {Module === "Contacts" &&(
            <InputGroup className="mb-3">
            <InputGroup.Text id="inputGroup-sizing-default">Contacts Api Name (SMS Number Field)</InputGroup.Text>
            <FormControl
            aria-label="From"
            aria-describedby="inputGroup-sizing-default"
            value={smsnumberapiname.ContactsApiName}
            onChange={(e)=>setSmsnumberapiname((olddata)=>({...olddata,ContactsApiName:e.target.value}))}
            />
            </InputGroup>
          )}

          {Module === "Deals" &&(
            <InputGroup className="mb-3">
            <InputGroup.Text id="inputGroup-sizing-default">Deals Api Name (SMS Number Field)</InputGroup.Text>
            <FormControl
            aria-label="From"
            aria-describedby="inputGroup-sizing-default"
            value={smsnumberapiname.DealsApiName}
            onChange={(e)=>setSmsnumberapiname((olddata)=>({...olddata,DealsApiName:e.target.value}))}
            />
            </InputGroup>
          )}
          


        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={()=>setShow(false)}>
            Close
          </Button>
          <Button variant="primary" onClick={UpdateOrgVariable}>
            Save Changes
          </Button>
        </Modal.Footer>
      </Modal>

      <Row style={{marginTop:"5px"}}>
        <Col>
          <InputGroup className="mb-3">
            <InputGroup.Text id="inputGroup-sizing-default">From</InputGroup.Text>
            <FormControl
              aria-label="From"
              aria-describedby="inputGroup-sizing-default"
              value={twilionumber}
            />
          </InputGroup>
        </Col>
      </Row>

      <Row >
        <Col style={{marginTop:"20px"}}>
        <p className='to'>To</p>
        <p style={{fontSize:"12px",color:"green"}}>Note: Missed '+' will be added before number.</p>
        </Col>
        <Col sm={10}  style={{ border:"1px solid #bdc3c7", borderRadius:5, margin:10, height:150, overflowY:"scroll"}}>
            {entityid.map((data, index) => {
              return(
                <div style={{ listStyleType : 'none'}} key={index}>
                <li style={{ padding: '2px 0px' , margin:"5px 0px", backgroundColor:"#F2F3F4"}}>{data.FirstName} {data.LastName} {data.PhoneNumber}</li>
                </div>
              )
            })}
          
        </Col>
      </Row>

      <Row>
        <Col sm={2} style={{marginTop:"10px"}}>
          <p>Template</p>
        </Col>
        <Col style={{marginBottom:"10px"}}>
        <Form.Select
        onChange={SelectHandler}
        
        >
          <option setdata="">Default</option>
          {smstemplate?.map((data,index)=>{
            return <option setdata={data.twiliosms16__Template_Message} templateid={data.id}>{data.Name}</option>
          })}
        </Form.Select>
        </Col>
        <Col sm={2}>
        </Col>
      </Row>

      <Row>
        <Col>
          <InputGroup>
            <InputGroup.Text>Message</InputGroup.Text>
            <Form.Control as="textarea" value={templatemessage} onChange={(e)=>setTemplatemessage(e.target.value)} rows={5} />
          </InputGroup>
          
        </Col>
        
      </Row>

      <Row style={{ marginTop: "10px" }}>
        <Col sm={4}>
        </Col>
        <Col>
        </Col>
        <Col sm={2}>
          {loader === false &&(
            <Button variant="primary" onClick={sendhandler}>Send</Button>
          )}

          {loader === true &&(
            <Button variant="primary" onClick={sendhandler} disabled><Spinner as="span" animation="grow" size="sm" role="status" aria-hidden="true"/>Send</Button>
          )}

          {/* <Button onClick={BulkNumberHandler}>Check</Button> */}
          
        </Col>
        <Col>
        
        </Col>
        
          <Col sm={4}>
          {sid === true &&(
            <p id="showalrtmsg" style={{color:"green"}}></p>
          )}
          </Col>
      </Row>

      {id.map((data,index)=>{
        return <p>{index}:{data}</p>
      })}
      
      {/* {sid === true &&(
        <Row style={{ marginTop: "10px" }}>
        <Col sm={11}  style={{ border:"1px solid #bdc3c7", borderRadius:5, margin:10, height:115, overflowY:"scroll", marginLeft:"30px"}}>
        <div style={{height:10}}>
          {smsactivityid?.map((data,index)=>{
            return <p>SMS Activity id: <span>{data}</span> <a href={`https://crm.zoho.com/crm/org49977731/tab/CustomModule3/${data}`} target="_blank">Check</a></p>
          })}
        
        </div>
        </Col>
      </Row>
      )} */}
      
    </Container>
    )
}
export default BulkSMS;